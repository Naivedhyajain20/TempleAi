import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { useSomPath } from "@/contexts/SomPathContext";
import type { Pass } from "@/contexts/useVisitQueue";
import { api } from "@/lib/api";
import type { useReadings } from "./twin/useReadings";
import ParkingUpdate from "./ParkingUpdate";
import { ScanLine, Download, Printer } from "lucide-react";

type Report = {
  history: { created: number; action: string }[];
  messages: { created: number; name: string; email: string; message: string }[];
  traffic: { created: number; partySize: number; stage: string }[];
};
const stamp = (n: number) =>
  new Date(n).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
async function decode(file: File) {
  const { default: jsQR } = await import("jsqr");
  const img = await createImageBitmap(file);
  const c = document.createElement("canvas");
  const scale = Math.min(1, 1800 / Math.max(img.width, img.height));
  c.width = img.width * scale;
  c.height = img.height * scale;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const result = jsQR(
    ctx.getImageData(0, 0, c.width, c.height).data,
    c.width,
    c.height,
  );
  if (!result) throw Error("No QR found. Try a closer, sharper photo.");
  return api<Pass>("scan", { qr: result.data });
}
function reportCSV(rows: number[]) {
  const csv = ["Hour IST,Visitors", ...rows.map((n, i) => i + ":00," + n)].join(
    "\n",
  );
  const a = document.createElement("a");
  a.download = "sompath-arrivals.csv";
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function StaffDesk({
  updates,
}: {
  updates: ReturnType<typeof useReadings>;
}) {
  const { queue } = useSomPath();
  const { data, busy, send } = queue;
  const { zones, readings } = updates;
  const [verified, setVerified] = useState<Pass>();
  const [checking, setChecking] = useState(false);
  const report = useQuery({
    queryKey: ["report"],
    queryFn: () => api<Report>("report"),
    refetchInterval: 30000,
    retry: 0,
  });
  const stats = Array<number>(24).fill(0);
  for (const p of report.data?.traffic ?? [])
    if (p.stage !== "cancelled")
      stats[new Date(p.created + 19800000).getUTCHours()] += p.partySize;
  const peak = Math.max(...stats);
  const counts = zones.filter((z) => !z.id.startsWith("parking-"));
  if (!data)
    return (
      <p role="status">
        {queue.error ? "Queue offline. Retrying…" : "Getting queue…"}
      </p>
    );
  const control = (action: string) =>
    send("control", { action, number: data.called });
  return (
    <div className="space-y-5">
      <div className="visit-grid">
        <article className="visit-sheet">
          <h3 className="text-xl font-semibold">Darshan queue</h3>
          <div aria-live="polite">
            <strong>
              {data.called
                ? "#" + data.called
                : data.paused
                  ? "Paused"
                  : "Ready"}
            </strong>
            <p>
              {data.count} waiting groups {data.paused && " • Paused"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={
                queue.error ||
                busy ||
                !!data.called ||
                !data.count ||
                data.paused
              }
              onClick={() => control("next")}
            >
              Call next
            </Button>
            <Button
              variant="outline"
              disabled={queue.error || busy || !data.called}
              onClick={() => control("served")}
            >
              Complete
            </Button>
            <Button
              variant="outline"
              disabled={queue.error || busy || !data.called}
              onClick={() => control("skipped")}
            >
              Skip
            </Button>
            <Button
              variant="outline"
              disabled={queue.error || busy}
              onClick={() => control(data.paused ? "resume" : "pause")}
            >
              {data.paused ? "Resume" : "Pause"}
            </Button>
          </div>
          {queue.error && (
            <p role="alert">Queue updates unavailable. Check the connection.</p>
          )}
          <ol className="max-h-64 overflow-y-auto divide-y">
            {data.line.map((p) => (
              <li key={p.number} className="py-2 text-sm">
                #{p.number} · {p.label} ({p.partySize})<br />
                {p.lane} · {p.stage}
              </li>
            ))}
          </ol>
          <label className="cursor-pointer flex gap-2">
            <ScanLine /> Verify QR photo
            <input
              type="file"
              disabled={queue.error || checking}
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                setChecking(true);
                setVerified(undefined);
                try {
                  setVerified(await decode(file));
                } catch (e) {
                  toast.error((e as Error).message);
                } finally {
                  setChecking(false);
                }
              }}
            />
          </label>
          <p role="status">
            {checking
              ? "Reading QR…"
              : verified
                ? data.line.some((p) => p.number === verified.number)
                  ? "Verified #" +
                    verified.number +
                    " · " +
                    verified.label +
                    " · " +
                    verified.partySize +
                    " visitors"
                  : "Pass no longer active"
                : ""}
          </p>
        </article>
        <div className="visit-sheet">
          <h3 className="text-xl font-semibold">Visitor notices</h3>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              send("control", {
                action: "notice",
                text: new FormData(e.currentTarget).get("text"),
              });
            }}
          >
            <label>
              Message for all visitors
              <input
                key={data.notice}
                name="text"
                defaultValue={data.notice}
                maxLength={160}
                placeholder="Enter a queue update"
              />
            </label>
            <Button disabled={queue.error || busy}>Publish</Button>{" "}
            <Button
              disabled={queue.error || busy || !data.notice}
              type="button"
              variant="outline"
              onClick={() => send("control", { action: "notice", text: "" })}
            >
              Clear
            </Button>
          </form>
          {data.notice && <p>{data.notice}</p>}
          {report.isError && <p role="alert">Staff records unavailable.</p>}
          <details>
            <summary>Enquiries ({report.data?.messages.length ?? 0})</summary>
            {report.data?.messages.map((m, i) => (
              <div key={i} className="py-3 border-t">
                <b>{m.name}</b>
                <p>
                  {m.email} · {stamp(m.created)}
                </p>
                <p className="whitespace-pre-line">{m.message}</p>
              </div>
            ))}
          </details>
          <details>
            <summary>Activity history</summary>
            {report.data?.history.map((m, i) => (
              <p key={i} className="py-2 border-t text-sm">
                {stamp(m.created)} · {m.action}
              </p>
            ))}
          </details>
        </div>
      </div>
      <ParkingUpdate updates={updates} />
      <div className="visit-sheet staff-report">
        <h3 className="text-xl font-semibold">Queue arrivals by hour</h3>
        <p className="text-sm">
          Visitors on issued passes over the past 30 days, excluding
          cancellations. Times in IST.
        </p>
        {report.isError ? (
          <p role="alert">Arrival records unavailable.</p>
        ) : report.isPending ? (
          <p>Loading arrivals…</p>
        ) : peak > 0 ? (
          <>
            <div className="flex gap-1 h-28 items-end">
              {stats.map((n, i) => (
                <div
                  key={i}
                  className="flex-1 bg-primary rounded-t"
                  title={i + ":00 · " + n}
                  style={{ height: Math.max(1, (n / peak) * 100) + "%" }}
                />
              ))}
            </div>
            <div className="flex justify-between text-xs">
              {["00", "06", "12", "18", "23"].map((h) => (
                <span key={h}>{h}:00</span>
              ))}
            </div>
            <p>
              Peak hour {stats.indexOf(peak)}:00 · {peak} visitors
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => reportCSV(stats)}>
                <Download />
                CSV
              </Button>
              <Button variant="outline" onClick={() => window.print()}>
                <Printer />
                Print / Save PDF
              </Button>
            </div>
          </>
        ) : (
          <p>No arrivals recorded yet.</p>
        )}
        <h3 className="text-xl font-semibold">Recent counts by zone</h3>
        {counts.length === 0 ? (
          <p>
            Publish a manual count or a reviewed camera estimate to compare
            zones.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {counts.map((z) => (
              <div key={z.id} className="border-t pt-3">
                <b>{z.place}</b>
                <p>
                  {z.currentCount} people · {z.status}
                </p>
                <p className="text-xs">
                  {stamp(Date.parse(z.capturedAt))} IST ·{" "}
                  {readings.filter((r) => r.zone === z.id).length} readings
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
