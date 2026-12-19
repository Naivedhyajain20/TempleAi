import { Radio, RefreshCcw } from "lucide-react";
import { useSomPath } from "@/contexts/SomPathContext";

export default function LiveStatus() {
  const { connection, queue, language, portalMode, activeSection } =
    useSomPath();
  const live = connection === "live" && !queue.error && !!queue.data;
  const syncing = !queue.error && connection !== "retrying";
  const Icon = live ? Radio : RefreshCcw;
  const status = live
    ? ["Live updates", "लाइव अपडेट", "લાઇવ અપડેટ"]
    : syncing
      ? ["Connecting…", "जुड़ रहा है…", "જોડાઈ રહ્યું છે…"]
      : [
          "Reconnecting · data may be outdated",
          "फिर से जुड़ रहे हैं · जानकारी पुरानी हो सकती है",
          "ફરી જોડાઈ રહ્યા છીએ · માહિતી જૂની હોઈ શકે",
        ];
  const visitor = portalMode === "user";
  const showNotice = visitor && activeSection !== "queue-management";
  return (
    <div className={visitor ? "container mx-auto px-4 sm:px-6 pt-2" : "pt-1"}>
      <div
        className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"
        role="status"
      >
        <Icon
          aria-hidden="true"
          size={16}
          className={
            live ? "text-emerald-600 dark:text-emerald-400" : "text-primary"
          }
        />
        {status[language]}
      </div>
      {showNotice && (queue.data?.notice || queue.data?.paused) && (
        <div
          className="mt-3 border-l-4 border-primary rounded-r-xl bg-card/90 px-4 py-3 text-sm break-words"
          role="status"
        >
          {queue.data.paused && (
            <p className="font-semibold">
              {["Queue paused", "कतार रुकी है", "કતાર રોકાઈ છે"][language]}
            </p>
          )}
          {queue.data.notice}
        </div>
      )}
    </div>
  );
}
