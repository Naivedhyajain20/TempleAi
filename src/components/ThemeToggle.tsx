import { Moon, Sun, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
const modes = ["system", "light", "dark"] as const;
export default function ThemeToggle() {
  const [mode, set] = useState<typeof modes[number]>("system");
  useEffect(() => {
    try { set(modes.find((m) => m === localStorage.getItem("theme")) || "system"); }
    catch { /* Use system theme without storage. */ }
  }, []);
  const next = modes[(modes.indexOf(mode) + 1) % modes.length];
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      document.documentElement.classList.toggle(
        "dark",
        mode === "dark" || (mode === "system" && media.matches),
      );
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [mode]);
  const Icon = mode === "system" ? Monitor : mode === "dark" ? Moon : Sun;
  return (
    <Button
      variant="ghost"
      size="icon"
      title={mode + " theme"}
      aria-label={"Switch to " + next + " theme"}
      onClick={() => {
        localStorage.setItem("theme", next);
        set(next);
      }}
    >
      <Icon />
    </Button>
  );
}
