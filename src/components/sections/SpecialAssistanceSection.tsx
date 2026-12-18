import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Accessibility, ListChecks, HeartHandshake, MapPin, CheckCircle2, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useSomPath } from "@/contexts/SomPathContext";

interface ChecklistItem {
  id: string;
  label: string;
  detail: string;
}

const CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: "step-free-entry",
    label: "Use step-free gate approach",
    detail: "Ask the gate team about step-free routes and lift access.",
  },
  {
    id: "wheelchair-desk",
    label: "Locate wheelchair support desk",
    detail: "Ask at the main gate about wheelchair availability.",
  },
  {
    id: "rest-points",
    label: "Plan shaded seating & water breaks",
    detail: "Identify a rest stop before joining the queue.",
  },
  {
    id: "priority-lane",
    label: "Check senior & assisted darshan lane",
    detail: "Carry valid ID to confirm senior citizen or family assistance entry with temple staff.",
  },
  {
    id: "accessible-facilities",
    label: "Verify accessible washrooms before joining line",
    detail: "Confirm accessible washroom locations with on-site staff.",
  },
];

const HELP_DIRECTORY = [
  {
    title: "Wheelchair & Mobility Desk",
    location: "Main gate",
    note: "Confirm wheelchair stock and escort availability with staff at the gate.",
  },
  {
    title: "Senior & Family Priority Assistance",
    location: "Ask on arrival",
    note: "Confirm eligibility and current access arrangements with staff.",
  },
  {
    title: "First-Aid & Medical Room",
    location: "Location unconfirmed",
    note: "Contact on-site staff for immediate help.",
  },
];

const STORAGE_KEY = "sompath_assistance_checklist_v1";

const SpecialAssistanceSection = () => {
  const { navigateToSection } = useSomPath();
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : ["step-free-entry"];
    } catch {
      return ["step-free-entry"];
    }
  });
  const [savedNotice, setSavedNotice] = useState("Saved on this device");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedIds));
      setSavedNotice("Saved on this device");
    } catch {
      setSavedNotice("Unable to persist locally");
    }
  }, [checkedIds]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <section id="special-assistance" className="py-10 sm:py-14">
      <div className="container mx-auto px-4 sm:px-6 space-y-8">
        <div className="max-w-3xl space-y-2">
          <div className="flex items-center gap-3">
            <span className="liquid-icon-tile-slate" aria-hidden="true">
              <Accessibility className="w-5 h-5" />
            </span>
            <Badge variant="outline" className="text-xs font-semibold">
              Inclusive Visit Planner
            </Badge>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Special Assistance & Pre-Visit Checklist
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            This checklist stays on this device. It does not request assistance. Confirm
            real-time availability with on-site staff upon arrival.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Pre-Visit Checklist */}
          <div className="lg:col-span-7 liquid-glass-dense rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
              <div className="flex items-center gap-2 font-bold text-base">
                <ListChecks className="w-5 h-5 text-primary" aria-hidden="true" />
                <span>Pre-Visit Checklist</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-success font-semibold tabular-data">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>
                  {checkedIds.length}/{CHECKLIST_ITEMS.length} · {savedNotice}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="h-1.5 rounded-full bg-muted overflow-hidden mb-3">
                <motion.div
                  initial={false}
                  animate={{ scaleX: checkedIds.length / CHECKLIST_ITEMS.length }}
                  transition={SPRING_SNAPPY}
                  className="h-full w-full origin-left bg-primary rounded-full"
                />
              </div>
              {CHECKLIST_ITEMS.map((item) => {
                const checked = checkedIds.includes(item.id);
                return (
                  <motion.label
                    key={item.id}
                    whileTap={{ scale: 0.99 }}
                    className={cn(
                      "flex items-start gap-3 sm:gap-3.5 p-3.5 sm:p-4 rounded-2xl border cursor-pointer transition-colors",
                      checked
                        ? "bg-primary/10 border-primary/40"
                        : "bg-background/60 border-border hover:border-primary/35",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(item.id)}
                      className="mt-1 h-5 w-5 rounded border-border accent-primary shrink-0"
                    />
                    <div className="space-y-1">
                      <div className="font-semibold text-sm">{item.label}</div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </motion.label>
                );
              })}
            </div>
          </div>

          {/* Help Directory + Map Action */}
          <div className="lg:col-span-5 space-y-4">
            <div className="liquid-glass-frosted rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 font-bold text-base">
                <HeartHandshake className="w-5 h-5 text-primary" aria-hidden="true" />
                <span>On-Site Help Directory</span>
              </div>

              <div className="space-y-3">
                {HELP_DIRECTORY.map((entry) => (
                  <div
                    key={entry.title}
                    className="liquid-glass-dense rounded-2xl p-4 space-y-1 text-xs"
                  >
                    <div className="font-bold text-sm">{entry.title}</div>
                    <div className="text-primary font-semibold">{entry.location}</div>
                    <p className="text-muted-foreground leading-relaxed">{entry.note}</p>
                  </div>
                ))}
              </div>

              <Button
                type="button"
                size="lg"
                onClick={() => navigateToSection("temple-map", { facilityId: "facilities" })}
                className="w-full rounded-2xl font-semibold"
              >
                <MapPin className="w-4 h-4 mr-2" aria-hidden="true" />
                Find facilities
                <ArrowRight className="w-4 h-4 ml-1.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SpecialAssistanceSection;
