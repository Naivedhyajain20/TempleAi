import { useSomPath } from "@/contexts/SomPathContext";
import { useReadings } from "./twin/useReadings";
import { countTime } from "./twin/observations";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "./ui/dialog";
import { Button } from "./ui/button";

export default function AdminDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { queue, navigateToSection } = useSomPath();
  const { zones, error, pending } = useReadings(open);
  const data = queue.data;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogTitle>Operations overview</DialogTitle>
        <DialogDescription>
          {queue.error
            ? "Queue unavailable"
            : !data
              ? "Loading queue…"
              : [
                  data.paused ? "Paused" : "Open",
                  data.count + " waiting",
                  data.called && "Calling #" + data.called,
                ]
                  .filter(Boolean)
                  .join(" · ")}
        </DialogDescription>
        {data?.notice && (
          <p className="break-words bg-primary/10 rounded-xl p-3">
            {data.notice}
          </p>
        )}
        <h3 className="font-semibold">Recent staff counts</h3>
        {error ? (
          <p>Counts unavailable.</p>
        ) : pending ? (
          <p>Loading…</p>
        ) : !zones.length ? (
          <p>No recent counts.</p>
        ) : (
          <ul className="divide-y">
            {zones.map((z) => (
              <li
                key={z.id}
                className="flex justify-between gap-3 py-3 text-sm"
              >
                <div>
                  {z.place}
                  <div className="text-xs text-muted-foreground">
                    {countTime(z.capturedAt)}
                  </div>
                </div>
                <strong>
                  {z.currentCount}{" "}
                  {z.id.startsWith("parking-") ? "occupied" : "people"}
                </strong>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["admin-overview", "Manage queue"],
              ["crowd-prediction", "CCTV analyzer"],
              ["emergency-alerts", "Staff drills"],
              ["staff-map", "Zone map"],
            ] as const
          ).map(([id, label]) => (
            <Button
              key={id}
              variant={id === "admin-overview" ? "default" : "outline"}
              onClick={() => {
                onOpenChange(false);
                navigateToSection(id);
              }}
            >
              {label}
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
