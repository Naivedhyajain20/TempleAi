import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Users,
  Timer,
  ShieldAlert,
  CarFront,
  Info,
  Accessibility,
  Eye,
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SPRING_SNAPPY, SECTION_TRANSITION } from "@/lib/motion";
import { cn } from "@/lib/utils";
import templeHero from "@/assets/temple-hero.jpg";
import { useSomPath, SectionId } from "@/contexts/SomPathContext";

type JourneyStage = "arrival" | "darshan" | "operations";

interface ChallengeItem {
  id: string;
  stage: JourneyStage;
  icon: typeof Users;
  title: string;
  visitorExperience: string;
  sompathHelp: string;
  targetLabel: string;
  targetSection: SectionId;
}

const CHALLENGES: ChallengeItem[] = [
  {
    id: "traffic-jams",
    stage: "arrival",
    icon: CarFront,
    title: "Traffic congestion near gates",
    visitorExperience:
      "Families arriving by car or bus often circle full parking lots without knowing which approach road or shuttle bay is clear.",
    sompathHelp:
      "SomPath separates Car, Shuttle, and Walking arrival routes and shows walking distance from each parking zone to the nearest gate.",
    targetLabel: "Open Traffic & Parking",
    targetSection: "traffic-management",
  },
  {
    id: "overcrowding",
    stage: "arrival",
    icon: Users,
    title: "Sudden overcrowding at main entry",
    visitorExperience:
      "Festival mornings concentrate crowds at a single ceremonial gate while side entrances remain under-used.",
    sompathHelp:
      "View zone density on the Temple Map and choose less crowded entry corridors before joining the line.",
    targetLabel: "Open Temple Map",
    targetSection: "temple-map",
  },
  {
    id: "long-queues",
    stage: "darshan",
    icon: Timer,
    title: "Long queues without wait estimates",
    visitorExperience:
      "Standing in slow lines without an expected darshan time causes fatigue, especially for elders and young children.",
    sompathHelp:
      "Issue a digital queue token to track your position and estimated wait from shaded seating until your number is called.",
    targetLabel: "Open Queue System",
    targetSection: "queue-management",
  },
  {
    id: "no-realtime-info",
    stage: "darshan",
    icon: Info,
    title: "No clear real-time answers",
    visitorExperience:
      "Pilgrims frequently ask staff basic questions about Aarti times, drinking water, washrooms, and prasad counters.",
    sompathHelp:
      "Ask the Visitor Guide Concierge for verified daily Aarti timings, gates, and campus facilities in seconds.",
    targetLabel: "Open Visitor Concierge",
    targetSection: "tech-stack",
  },
  {
    id: "limited-accessibility",
    stage: "darshan",
    icon: Accessibility,
    title: "Limited accessibility visibility",
    visitorExperience:
      "Elderly devotees and wheelchair users struggle to locate step-free ramps, resting benches, and help desks beforehand.",
    sompathHelp:
      "Use the Special Assistance checklist to prepare your visit and jump directly to accessible campus facilities on the map.",
    targetLabel: "Open Special Assistance",
    targetSection: "special-assistance",
  },
  {
    id: "stampede-risk",
    stage: "operations",
    icon: ShieldAlert,
    title: "Corridor pressure & surge risks",
    visitorExperience:
      "Narrow sanctum approaches can quickly become unsafe when inflow exceeds exit throughput.",
    sompathHelp:
      "Staff monitor safety drill alerts and coordinate rapid crowd diversion across gates.",
    targetLabel: "Open Safety Alerts",
    targetSection: "emergency-alerts",
  },
  {
    id: "manual-monitoring",
    stage: "operations",
    icon: Eye,
    title: "Manual headcount guesswork",
    visitorExperience:
      "Relying on manual radio checks delays staffing adjustments until queues have already backed up.",
    sompathHelp:
      "Staff can estimate headcounts from snapshots exported from existing CCTV cameras.",
    targetLabel: "Open Crowd Analysis",
    targetSection: "crowd-prediction",
  },
];

const STAGES: { id: JourneyStage; label: string }[] = [
  { id: "arrival", label: "Arrival" },
  { id: "darshan", label: "During Darshan" },
  { id: "operations", label: "Staff Operations" },
];

const ProblemsSection = () => {
  const { navigateToSection } = useSomPath();
  const [selectedStage, setSelectedStage] = useState<JourneyStage | "all">("all");
  const [selectedId, setSelectedId] = useState<string>(CHALLENGES[0].id);
  const [mobileOpenId, setMobileOpenId] = useState<string | null>(CHALLENGES[0].id);

  const visibleChallenges =
    selectedStage === "all"
      ? CHALLENGES
      : CHALLENGES.filter((c) => c.stage === selectedStage);

  const activeItem =
    visibleChallenges.find((c) => c.id === selectedId) ?? visibleChallenges[0];

  return (
    <section id="problems" className="py-10 sm:py-14">
      <div className="container mx-auto px-4 sm:px-6 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="liquid-icon-tile" aria-hidden="true">
                <Users className="w-5 h-5" />
              </span>
              <span className="text-xs font-semibold text-primary">
                Visit Journey
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Seven bottlenecks during a temple visit — and how SomPath helps
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Explore what devotees and staff experience from arrival to sanctum exit, grouped by stage.
            </p>
          </div>

          {/* Stage Filter */}
          <div
            className="liquid-glass-clear rounded-2xl p-1 inline-flex items-center gap-1 self-start md:self-auto overflow-x-auto max-w-full"
            role="group"
            aria-label="Filter challenges by visit stage"
          >
            <button
              type="button"
              onClick={() => {
                setSelectedStage("all");
                setSelectedId(CHALLENGES[0].id);
              }}
              className={cn(
                "relative px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                selectedStage === "all"
                  ? "text-primary-foreground"
                  : "text-foreground/75 hover:text-foreground",
              )}
            >
              {selectedStage === "all" && (
                <motion.span
                  layoutId="problems-stage-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-xl bg-primary"
                />
              )}
              <span className="relative z-10">All (7)</span>
            </button>
            {STAGES.map((stage) => (
              <button
                key={stage.id}
                type="button"
                onClick={() => {
                  setSelectedStage(stage.id);
                  const first = CHALLENGES.find((c) => c.stage === stage.id);
                  if (first) {
                    setSelectedId(first.id);
                    setMobileOpenId(first.id);
                  }
                }}
                className={cn(
                  "relative px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                  selectedStage === stage.id
                    ? "text-primary-foreground"
                    : "text-foreground/75 hover:text-foreground",
                )}
              >
                {selectedStage === stage.id && (
                  <motion.span
                    layoutId="problems-stage-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-xl bg-primary"
                  />
                )}
                <span className="relative z-10">{stage.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Desktop: Selectable Topic Strip + Single Warm Photo & Detail Stage */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 space-y-2">
            {visibleChallenges.map((item) => {
              const Icon = item.icon;
              const isSelected = activeItem.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={cn(
                    "w-full text-left p-4 rounded-2xl flex items-center gap-3.5 transition-colors",
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-md"
                      : "liquid-glass-dense hover:border-primary/45",
                  )}
                >
                  <Icon
                    className={cn(
                      "w-5 h-5 shrink-0",
                      isSelected ? "text-primary-foreground" : "text-primary",
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm truncate">{item.title}</div>
                    <div
                      className={cn(
                        "text-xs capitalize",
                        isSelected ? "text-primary-foreground/80" : "text-muted-foreground",
                      )}
                    >
                      {item.stage === "darshan"
                        ? "During Darshan"
                        : item.stage === "operations"
                          ? "Staff Operations"
                          : "Arrival"}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 relative rounded-3xl overflow-hidden border border-border min-h-[420px] flex flex-col justify-end">
            <img
              src={templeHero.src}
              alt="Temple courtyard atmosphere"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(249,115,22,0.14) 0%, rgba(11,18,32,0.58) 55%, rgba(11,18,32,0.88) 100%)",
              }}
            />

            <div className="relative z-10 p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeItem.id}
                  variants={SECTION_TRANSITION}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="liquid-glass-dense rounded-3xl p-6 space-y-4"
                >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="liquid-icon-tile" aria-hidden="true">
                      <activeItem.icon className="w-5 h-5" />
                    </span>
                    <div>
                      <span className="text-xs font-semibold text-primary">
                        {activeItem.stage === "darshan"
                          ? "During Darshan"
                          : activeItem.stage === "operations"
                            ? "Staff Operations"
                            : "Arrival"}
                      </span>
                      <h3 className="text-xl font-bold">{activeItem.title}</h3>
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 text-sm">
                  <div className="p-3.5 rounded-2xl bg-background/60 border border-border">
                    <div className="text-xs font-semibold text-muted-foreground mb-1">
                      What visitors experience
                    </div>
                    <p className="text-foreground/90 leading-relaxed">
                      {activeItem.visitorExperience}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-primary/10 border border-primary/25">
                    <div className="text-xs font-semibold text-primary mb-1">
                      How SomPath helps
                    </div>
                    <p className="text-foreground/90 leading-relaxed">
                      {activeItem.sompathHelp}
                    </p>
                  </div>
                </div>

                <div className="pt-1">
                  <Button
                    type="button"
                    onClick={() => navigateToSection(activeItem.targetSection)}
                    className="rounded-xl font-semibold"
                  >
                    {activeItem.targetLabel}
                    <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
                  </Button>
                </div>
              </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Mobile: Stacked Disclosures */}
        <div className="space-y-2.5 lg:hidden">
          {visibleChallenges.map((item) => {
            const Icon = item.icon;
            const open = mobileOpenId === item.id;
            return (
              <div key={item.id} className="liquid-glass-dense rounded-2xl overflow-hidden">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setMobileOpenId(open ? null : item.id)}
                  className="w-full p-4 flex items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm">{item.title}</div>
                      <div className="text-xs text-muted-foreground capitalize">{item.stage}</div>
                    </div>
                  </div>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 text-muted-foreground shrink-0 transition-transform",
                      open && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                </button>

                {open && (
                  <div className="px-4 pb-4 pt-1 space-y-3 border-t border-border text-sm">
                    <p className="text-muted-foreground">
                      <strong className="text-foreground">Visitor experience:</strong>{" "}
                      {item.visitorExperience}
                    </p>
                    <p className="text-muted-foreground">
                      <strong className="text-primary">SomPath help:</strong> {item.sompathHelp}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => navigateToSection(item.targetSection)}
                      className="w-full rounded-xl font-semibold"
                    >
                      {item.targetLabel}
                      <ArrowRight className="w-4 h-4 ml-1.5" aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ProblemsSection;
