import { useState } from "react";
import { motion } from "motion/react";
import { QRCodeCanvas } from "qrcode.react";
import { Bell, Download, Clock3, MapPin } from "lucide-react";
import { Button } from "./ui/button";
import { useSomPath } from "@/contexts/SomPathContext";
import { useReadings } from "./twin/useReadings";
import { timings, trustFAQ } from "./visitInfo";
import { SPRING_GENTLE } from "@/lib/motion";

const copy = [
  [
    "Now serving",
    "Waiting groups",
    "Your turn",
    "Join queue",
    "Group name",
    "Visitors",
    "Lane",
    "Sign in to join",
    "Save pass",
    "Cancel pass",
    "Visit history",
    "Welcome",
    "Visit planner",
    "No active pass",
    "Ahead",
    "Paused",
    "Open map",
    "Alerts",
    "Queue pass only. Follow on-site instructions.",
  ],
  [
    "अभी दर्शन",
    "प्रतीक्षारत समूह",
    "आपकी बारी",
    "कतार में जुड़ें",
    "समूह का नाम",
    "यात्री",
    "कतार",
    "साइन इन करें",
    "पास सहेजें",
    "पास रद्द करें",
    "पिछली यात्राएँ",
    "स्वागत है",
    "यात्रा योजना",
    "कोई सक्रिय पास नहीं",
    "आगे",
    "रुकी हुई",
    "नक्शा खोलें",
    "सूचनाएँ",
    "केवल कतार पास। मंदिर के निर्देशों का पालन करें।",
  ],
  [
    "હાલમાં",
    "રાહ જોતા જૂથો",
    "તમારો વારો",
    "કતારમાં જોડાઓ",
    "જૂથનું નામ",
    "યાત્રીઓ",
    "કતાર",
    "સાઇન ઇન કરો",
    "પાસ સાચવો",
    "પાસ રદ કરો",
    "અગાઉની મુલાકાતો",
    "સ્વાગત છે",
    "મુલાકાત યોજના",
    "સક્રિય પાસ નથી",
    "આગળ",
    "વિરામ",
    "નકશો ખોલો",
    "સૂચનાઓ",
    "ફક્ત કતાર પાસ. સ્થળ પરની સૂચનાઓ અનુસરો.",
  ],
];
function savePass(number: number) {
  const qr = document.querySelector<HTMLCanvasElement>("#ticket-qr")!;
  const canvas = document.createElement("canvas");
  canvas.width = qr.width;
  canvas.height = qr.height + 54;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "black";
  ctx.font = "18px system-ui";
  ctx.fillText("SomPath #" + number, 18, 32);
  ctx.drawImage(qr, 0, 54);
  const image = canvas.toDataURL();
  const a = document.createElement("a");
  a.href = image;
  a.download = "SomPath-" + number + ".png";
  a.click();
  localStorage.setItem(
    "sompath.offline",
    JSON.stringify({ image, number, expires: Date.now() + 86400000 }),
  );
}
export default function QueueDemo() {
  const { queue, user, setAuthModalOpen, navigateToSection, language } =
    useSomPath();
  const [confirm, setConfirm] = useState(false);
  const { data, summary: pass, busy, send } = queue;
  const { readings } = useReadings();
  const slots = new Map<number, number[]>();
  for (const r of readings) {
    const date = new Date(r.captured_at);
    if (r.zone !== "main-gate" || Date.now() - date.getTime() > 30 * 86400000)
      continue;
    const hour = new Date(date.getTime() + 19800000).getUTCHours();
    if (hour >= 6 && hour < 22)
      slots.set(hour, [...(slots.get(hour) ?? []), r.people]);
  }
  const average = (a: number[]) => a.reduce((sum, n) => sum + n, 0) / a.length;
  const choices = [...slots]
    .filter(([, rows]) => rows.length >= 3)
    .sort((a, b) => average(a[1]) - average(b[1]));
  const t = copy[language];
  const [hint, setHint] = useState("");

  if (!data)
    return (
      <p role="status">
        {queue.error ? "Queue unavailable. Reconnecting…" : "Loading queue…"}
      </p>
    );
  const latest = data.passes[0];
  return (
    <div className="visit-grid">
      <div className="visit-sheet">
        {user?.demo ? (
          <p className="rounded-xl bg-primary/10 p-3 font-semibold">
            {
              [
                "Demo queue · This pass is for practice only.",
                "डेमो कतार · यह पास सिर्फ अभ्यास के लिए है।",
                "ડેમો કતાર · આ પાસ ફક્ત અભ્યાસ માટે છે.",
              ][language]
            }
          </p>
        ) : (
          <div className="flex justify-between gap-3 pb-5 border-b">
            <div>
              <p>{t[0]}</p>
              <strong>{data.called ? "#" + data.called : "—"}</strong>
            </div>
            <div>
              <p>{t[1]}</p>
              <strong>{data.count}</strong>
            </div>
          </div>
        )}
        {user && (
          <h3 className="text-2xl font-semibold">
            {t[11]}, {user.name}
          </h3>
        )}
        {(data.notice || data.paused || pass?.stage === "called") && (
          <div role="status" className="p-4 bg-primary/10 rounded-xl space-y-1">
            <b className="flex gap-2">
              <Bell size={18} />
              {t[17]}
            </b>
            {data.paused && <p>{t[15]}</p>}
            {data.notice && <p>{data.notice}</p>}
            {pass?.stage === "called" && (
              <p>
                {t[2]} #{pass.number}
              </p>
            )}
          </div>
        )}
        {!pass && user?.role === "devotee" && (
          <form
            key={user.id}
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setConfirm(false);
              send("join", {
                label: f.get("label"),
                lane: f.get("lane"),
                partySize: Number(f.get("partySize")),
              });
            }}
          >
            <label>
              {t[4]}
              <input
                name="label"
                required
                maxLength={40}
                defaultValue={
                  user.name === "Devotee" ? "" : user.name.slice(0, 40)
                }
              />
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              <label>
                {t[5]}
                <select name="partySize">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <label>
                {t[6]}
                <select name="lane">
                  <option>General</option>
                  <option>Senior Priority</option>
                </select>
              </label>
            </div>
            <Button className="w-full" disabled={busy || data.paused}>
              {t[3]}
            </Button>
          </form>
        )}
        {!user && (
          <Button className="w-full" onClick={() => setAuthModalOpen(true)}>
            {t[7]}
          </Button>
        )}
        {user?.role === "admin" && (
          <Button onClick={() => navigateToSection("admin-overview")}>
            Manage queue
          </Button>
        )}
        <p className="text-xs text-muted-foreground">{t[18]}</p>
        {data.passes.length > 0 && (
          <details>
            <summary>{t[10]}</summary>
            {data.passes.map((p) => (
              <p className="py-2 border-b text-sm" key={p.number}>
                #{p.number} · {new Date(p.created).toLocaleDateString()} ·{" "}
                {p.stage}
              </p>
            ))}
          </details>
        )}
      </div>
      {pass ? (
        <motion.article
          key={pass.number}
          initial={{ y: 12 }}
          animate={{ y: 0 }}
          transition={SPRING_GENTLE}
          className="visit-sheet pass text-center"
        >
          <div aria-live="polite">
            <p>
              {pass.stage === "called"
                ? t[2]
                : data.paused
                  ? t[15]
                  : t[14] +
                    " • " +
                    data.ahead +
                    " · ~" +
                    queue.waitMinutes +
                    " min"}
            </p>
            <strong className="text-primary">#{pass.number}</strong>
            <p>
              {pass.label} · {pass.partySize} · {pass.lane}
            </p>
          </div>
          {user?.demo ? (
            <strong>DEMO</strong>
          ) : (
            <QRCodeCanvas
              id="ticket-qr"
              value={pass.qr}
              size={240}
              marginSize={4}
              className="mx-auto max-w-full h-auto rounded-xl"
            />
          )}
          <div className="flex gap-2 justify-center flex-wrap">
            {!user?.demo && (
              <Button
                onClick={() => {
                  try {
                    savePass(pass.number);
                    setHint("Saved on this device for offline use.");
                  } catch {
                    setHint(
                      "Offline storage unavailable. Keep a screenshot of your pass.",
                    );
                  }
                }}
              >
                <Download />
                {t[8]}
              </Button>
            )}
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                if (!confirm) return setConfirm(true);
                send("cancel", { number: pass.number });
                setConfirm(false);
              }}
            >
              {confirm ? "Confirm cancellation" : t[9]}
            </Button>
            {confirm && (
              <Button variant="ghost" onClick={() => setConfirm(false)}>
                Keep pass
              </Button>
            )}
          </div>
          {hint && (
            <p role="status" className="text-sm">
              {hint}
            </p>
          )}
        </motion.article>
      ) : (
        <article className="visit-sheet">
          <Clock3 className="text-primary" />
          <h3 className="text-2xl font-semibold">{t[12]}</h3>
          {latest && (
            <p role="status">
              #{latest.number} · {latest.stage}
            </p>
          )}
          <p>
            {
              [
                timings,
                "दर्शन सुबह 6 से रात 10 बजे तक। आरती सुबह 7, दोपहर 12 और शाम 7 बजे।",
                "દર્શન સવારે 6 થી રાત્રે 10 સુધી. આરતી સવારે 7, બપોરે 12 અને સાંજે 7 વાગ્યે.",
              ][language]
            }
          </p>
          <p className="text-sm text-muted-foreground">
            {choices.length > 1
              ? "Lower observed main-gate crowd around " +
                choices[0][0] +
                ":00 IST, based on reviewed snapshots over 30 days. Conditions can change."
              : [
                  "Visit suggestions need at least three gate snapshots in each of two different hours.",
                  "सुझाव के लिए दो अलग घंटों में तीन-तीन तस्वीरें चाहिए।",
                  "સૂચન માટે બે અલગ કલાકે ત્રણ-ત્રણ તસવીરો જરૂરી છે.",
                ][language]}
          </p>
          <a className="underline block" href={trustFAQ}>
            Somnath Trust FAQ
          </a>
          <Button
            variant="outline"
            onClick={() => navigateToSection("temple-map")}
          >
            <MapPin />
            {t[16]}
          </Button>
        </article>
      )}
    </div>
  );
}
