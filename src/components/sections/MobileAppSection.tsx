import { revealPreview } from "@/lib/revealPreview";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Smartphone, Ticket, Map, HeartHandshake, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SPRING_SNAPPY, SECTION_TRANSITION } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useSomPath, SectionId } from "@/contexts/SomPathContext";

type PhoneTab = "visit" | "queue" | "map" | "help";

interface PhoneTabContent {
  id: PhoneTab;
  label: string;
  icon: typeof Smartphone;
  heading: string;
  summary: string;
  statusLine: string;
  ctaLabel: string;
  targetSection: SectionId;
}

const PHONE_TABS: PhoneTabContent[] = [
  {
    id: "visit",
    label: "Visit",
    icon: Smartphone,
    heading: "Plan Today’s Darshan",
    summary: "Review gate wait times, arrival parking, and Aarti timings before leaving.",
    statusLine: "Sandhya Aarti · 07:00 PM (Sample schedule)",
    ctaLabel: "Open Visit Challenges",
    targetSection: "problems",
  },
  {
    id: "queue",
    label: "Queue",
    icon: Ticket,
    heading: "Digital Queue Pass",
    summary: "Issue a demo token and track Waiting → Called → Served without standing in sun.",
    statusLine: "Demo token progression active",
    ctaLabel: "Open Queue System",
    targetSection: "queue-management",
  },
  {
    id: "map",
    label: "Map",
    icon: Map,
    heading: "2D & 3D Campus Map",
    summary: "Search gates, prasad counters, water kiosks, and crowd overlay zones.",
    statusLine: "Interactive 3D & Leaflet view",
    ctaLabel: "Open Temple Map",
    targetSection: "temple-map",
  },
  {
    id: "help",
    label: "Help",
    icon: HeartHandshake,
    heading: "Accessibility & Support",
    summary: "Check step-free gate ramps, wheelchair desks, and ask the Visitor Guide.",
    statusLine: "Checklist saved locally on device",
    ctaLabel: "Open Special Assistance",
    targetSection: "special-assistance",
  },
];

const MobileAppSection = () => {
  const { navigateToSection } = useSomPath();
  const [activeTab, setActiveTab] = useState<PhoneTab>("visit");
  const current = PHONE_TABS.find((t) => t.id === activeTab) ?? PHONE_TABS[0];

  return (
    <section id="mobile-app" className="py-10 sm:py-14">
      <div className="container mx-auto px-4 sm:px-6 space-y-8">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          {/* Left: Visitor Tasks & Try on This Site */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="liquid-icon-tile" aria-hidden="true">
                  <Smartphone className="w-5 h-5" />
                </span>
                <Badge variant="outline" className="text-xs font-semibold">
                  Mobile Web Preview
                </Badge>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Carry SomPath in your phone browser
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                No app store download required — every pilgrim tool works directly in your mobile
                browser. Preview the mobile flow on the phone screen and open any section live.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {PHONE_TABS.map((tab) => {
                const Icon = tab.icon;
                const selected = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => { setActiveTab(tab.id); revealPreview("phone-preview"); }}
                    className={cn(
                      "text-left p-4 rounded-2xl border transition-colors",
                      selected
                        ? "bg-primary/12 border-primary"
                        : "liquid-glass-dense hover:border-primary/40",
                    )}
                  >
                    <Icon className="w-5 h-5 text-primary mb-2" aria-hidden="true" />
                    <div className="font-semibold text-sm">{tab.heading}</div>
                    <p className="text-xs text-muted-foreground mt-1">{tab.summary}</p>
                  </button>
                );
              })}
            </div>

            <div>
              <Button
                type="button"
                size="lg"
                onClick={() => navigateToSection(current.targetSection)}
                className="rounded-2xl font-semibold"
              >
                Try on this site
                <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
              </Button>
            </div>
          </div>

          {/* Right: Interactive Phone Scale Preview */}
          <div id="phone-preview" className="scroll-mt-24 lg:col-span-6 flex justify-center">
            <div className="w-full max-w-[340px] rounded-[2.5rem] p-3 liquid-glass-frosted border-2 border-border shadow-2xl">
              <div className="rounded-[2rem] bg-background border border-border overflow-hidden flex flex-col min-h-[440px] justify-between p-4">
                {/* Phone Top Notch / Status */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground px-1">
                    <span>SomPath Web</span>
                    <span className="text-primary">Mobile Preview</span>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeTab}
                      variants={SECTION_TRANSITION}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="liquid-glass-dense rounded-2xl p-4 space-y-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="liquid-icon-tile w-9 h-9 rounded-xl" aria-hidden="true">
                          <current.icon className="w-4 h-4" />
                        </span>
                        <div>
                          <div className="text-xs text-muted-foreground">{current.label}</div>
                          <div className="font-bold text-sm">{current.heading}</div>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {current.summary}
                      </p>
                      <div className="px-3 py-2 rounded-xl bg-muted/70 text-[11px] font-medium">
                        {current.statusLine}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => navigateToSection(current.targetSection)}
                        className="w-full rounded-xl text-xs font-semibold"
                      >
                        {current.ctaLabel}
                        <ArrowRight className="w-3.5 h-3.5 ml-1.5" aria-hidden="true" />
                      </Button>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Glass Action Tab Bar */}
                <div
                  className="liquid-glass-clear rounded-2xl p-1 grid grid-cols-4 gap-1 mt-4"
                  role="tablist"
                  aria-label="Mobile preview tabs"
                >
                  {PHONE_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = tab.id === activeTab;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                          "relative py-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer",
                          active
                            ? "text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="mobile-preview-tab"
                            transition={SPRING_SNAPPY}
                            className="absolute inset-0 rounded-xl bg-primary"
                          />
                        )}
                        <Icon className="w-3.5 h-3.5 relative z-10" aria-hidden="true" />
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MobileAppSection;
