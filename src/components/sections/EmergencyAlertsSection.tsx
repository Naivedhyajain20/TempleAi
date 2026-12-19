import { revealPreview } from "@/lib/revealPreview";
import { api } from "@/lib/api";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ShieldAlert,
  AlertTriangle,
  HeartPulse,
  CircleCheck,
  RotateCcw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SPRING_SNAPPY, SECTION_TRANSITION } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface DrillIncident {
  id: string;
  title: string;
  severity: "Critical" | "Elevated" | "Medical";
  zone: string;
  time: string;
  assignedTeam: string;
  status: "Open Drill" | "Acknowledged";
  summary: string;
  actionGuide: string;
}

const drillStart = Date.now();
function drillTime(minutesAgo: number) {
  return new Date(drillStart - minutesAgo * 60000).toLocaleTimeString("en-GB", {
    timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit",
  }) + " IST";
}

const INITIAL_DRILLS: DrillIncident[] = [
  {
    id: "DRILL-101",
    title: "Gate 1 Crowd Bottleneck",
    severity: "Critical",
    zone: "East Gate Approach",
    time: drillTime(0),
    assignedTeam: "Security Team A",
    status: "Open Drill",
    summary:
      "Simulated inflow spike exceeding 85% gate corridor capacity during a practice run.",
    actionGuide:
      "Open North Gate overflow lane and instruct queue stewards to pause new entry for 4 minutes.",
  },
  {
    id: "DRILL-102",
    title: "Wheelchair Medical Escort",
    severity: "Medical",
    zone: "South Exit Ramp",
    time: drillTime(7),
    assignedTeam: "First-Aid Unit 2",
    status: "Open Drill",
    summary:
      "Simulated heat exhaustion report near the shaded resting bench outside the South Exit ramp.",
    actionGuide:
      "Dispatch First-Aid Unit 2 with hydration kit and clear wheelchair access from South Gate.",
  },
  {
    id: "DRILL-103",
    title: "Prasad Hall Queue Spillover",
    severity: "Elevated",
    zone: "Prasad Counter West",
    time: drillTime(19),
    assignedTeam: "Steward Squad B",
    status: "Acknowledged",
    summary:
      "Simulated line overlap between Prasad distribution and drinking water kiosks.",
    actionGuide:
      "Maintain rope stanchion split and direct exiting devotees toward Triveni Promenade.",
  },
];

const EmergencyAlertsSection = () => {
  const cache = useQueryClient();
  const key = ["drills"];
  const query = useQuery({
    queryKey: key,
    queryFn: async () =>
      api<DrillIncident[] | null>("drills"),
    refetchInterval: 30000,
  });
  const incidents = query.data ?? INITIAL_DRILLS;
  const save = useMutation({
    mutationFn: (list: DrillIncident[]) =>
      api<DrillIncident[]>("drills", { list, previous: query.data }),
    onSuccess: (list) => {
      cache.setQueryData(key, list);
      toast.success("Drill saved");
    },
    onError: (error) => { toast.error(error.message); void query.refetch(); },
    networkMode: "always",
  });
  function setIncidents(
    value: DrillIncident[] | ((old: DrillIncident[]) => DrillIncident[]),
  ) {
    save.mutate(typeof value === "function" ? value(incidents) : value);
  }
  const [selectedId, setSelectedId] = useState<string>(INITIAL_DRILLS[0].id);
  const [filterStatus, setFilterStatus] = useState<"all" | "open">("all");

  if (query.data === undefined)
    return (
      <p role="status">
        {query.isError ? "Drills unavailable" : "Loading drills…"}
      </p>
    );
  const visibleIncidents =
    filterStatus === "open"
      ? incidents.filter((inc) => inc.status === "Open Drill")
      : incidents;

  const selectedIncident =
    visibleIncidents.find((inc) => inc.id === selectedId) ??
    incidents.find((inc) => inc.id === selectedId) ??
    incidents[0];

  const handleAcknowledge = (id: string) => {
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === id ? { ...inc, status: "Acknowledged" } : inc,
      ),
    );
  };

  const resetDrills = () => {
    setIncidents(INITIAL_DRILLS);
    setSelectedId(INITIAL_DRILLS[0].id);
    setFilterStatus("all");
  };

  return (
    <section id="emergency-alerts" className="py-10 sm:py-14">
      <div className="container mx-auto px-4 sm:px-6 space-y-6">
        {/* Header + Light Glass Filter Framing */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="liquid-icon-tile" aria-hidden="true">
                <ShieldAlert className="w-5 h-5" />
              </span>
              <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40 text-xs font-semibold">
                Staff practice · No public alert
              </Badge>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Safety Alerts & Drill Inbox
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Select a staff drill scenario, review assigned responders, and
              acknowledge it to test coordination.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            <div className="liquid-glass-clear rounded-2xl p-1 flex items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => setFilterStatus("all")}
                className={cn(
                  "relative px-3 py-1.5 rounded-xl font-semibold transition-colors cursor-pointer",
                  filterStatus === "all"
                    ? "text-primary-foreground"
                    : "text-foreground/75 hover:text-foreground",
                )}
              >
                {filterStatus === "all" && (
                  <motion.span
                    layoutId="drill-filter-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-xl bg-primary"
                  />
                )}
                <span className="relative z-10">
                  All Drills ({incidents.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus("open")}
                className={cn(
                  "relative px-3 py-1.5 rounded-xl font-semibold transition-colors cursor-pointer",
                  filterStatus === "open"
                    ? "text-primary-foreground"
                    : "text-foreground/75 hover:text-foreground",
                )}
              >
                {filterStatus === "open" && (
                  <motion.span
                    layoutId="drill-filter-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-xl bg-primary"
                  />
                )}
                <span className="relative z-10">
                  Open (
                  {incidents.filter((i) => i.status === "Open Drill").length})
                </span>
              </button>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={resetDrills}
              aria-label="Reset drill inbox"
              className="rounded-xl"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Inbox + Readable Dense Detail Pane */}
        <div className="grid xl:grid-cols-12 gap-6 items-start">
          {/* Incident Inbox */}
          <div className="xl:col-span-5 liquid-glass-dense rounded-3xl overflow-hidden divide-y divide-border">
            {visibleIncidents.length === 0 ? (
              <div className="p-8 text-center space-y-2 text-sm">
                <CircleCheck
                  className="w-7 h-7 text-success mx-auto"
                  aria-hidden="true"
                />
                <div className="font-semibold">
                  All drill alerts acknowledged
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setFilterStatus("all")}
                >
                  View all drills
                </Button>
              </div>
            ) : (
              visibleIncidents.map((inc) => {
                const isSelected = selectedIncident?.id === inc.id;
                const isAck = inc.status === "Acknowledged";
                const SevIcon =
                  inc.severity === "Medical"
                    ? HeartPulse
                    : inc.severity === "Critical"
                      ? ShieldAlert
                      : AlertTriangle;

                return (
                  <button
                    key={inc.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(inc.id);
                      revealPreview("incident-detail", 1280);
                    }}
                    className={cn(
                      "w-full text-left p-4 transition-colors",
                      isSelected ? "bg-muted/80" : "hover:bg-muted/40",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold text-sm">
                        <SevIcon
                          className={cn(
                            "w-4 h-4 shrink-0",
                            isAck
                              ? "text-emerald-600 dark:text-emerald-300"
                              : inc.severity === "Critical"
                                ? "text-red-500"
                                : "text-amber-500",
                          )}
                          aria-hidden="true"
                        />
                        <span>{inc.title}</span>
                      </div>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[11px] shrink-0",
                          isAck
                            ? "border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                            : inc.severity === "Critical"
                              ? "border-red-500/40 text-red-600 dark:text-red-300"
                              : "border-amber-500/40 text-amber-700 dark:text-amber-300",
                        )}
                      >
                        {inc.status}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1.5 tabular-data flex flex-wrap justify-between gap-x-2 gap-y-0.5">
                      <span>{inc.zone}</span>
                      <span>
                        {inc.time} · {inc.assignedTeam}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Incident Detail Pane */}
          <div
            id="incident-detail"
            className="scroll-mt-24 xl:col-span-7 liquid-glass-dense rounded-3xl p-4 sm:p-7"
          >
            <AnimatePresence mode="wait">
              {selectedIncident && (
                <motion.div
                  key={`${selectedIncident.id}-${selectedIncident.status}`}
                  variants={SECTION_TRANSITION}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="space-y-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border">
                    <div className="space-y-1">
                      <div className="text-xs font-mono text-muted-foreground">
                        {selectedIncident.id} · Local Drill Scenario
                      </div>
                      <h3 className="text-2xl font-bold">
                        {selectedIncident.title}
                      </h3>
                    </div>

                    <Badge
                      className={cn(
                        "text-xs font-semibold px-3 py-1",
                        selectedIncident.status === "Acknowledged"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35"
                          : selectedIncident.severity === "Critical"
                            ? "bg-red-500/15 text-red-600 dark:text-red-300 border-red-500/35"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35",
                      )}
                      variant="outline"
                    >
                      {selectedIncident.status}
                    </Badge>
                  </div>

                  <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-3 text-xs tabular-data">
                    <div className="p-3 rounded-2xl border border-border bg-background/60">
                      <dt className="text-muted-foreground">Severity</dt>
                      <dd className="font-bold mt-1">
                        {selectedIncident.severity}
                      </dd>
                    </div>
                    <div className="p-3 rounded-2xl border border-border bg-background/60">
                      <dt className="text-muted-foreground">Zone</dt>
                      <dd className="font-bold mt-1">
                        {selectedIncident.zone}
                      </dd>
                    </div>
                    <div className="p-3 rounded-2xl border border-border bg-background/60">
                      <dt className="text-muted-foreground">Logged Time</dt>
                      <dd className="font-bold mt-1">
                        {selectedIncident.time}
                      </dd>
                    </div>
                    <div className="p-3 rounded-2xl border border-border bg-background/60">
                      <dt className="text-muted-foreground">Assigned Team</dt>
                      <dd>
                        <select
                          aria-label="Assign drill team"
                          className="w-full mt-1 bg-background py-2"
                          value={selectedIncident.assignedTeam}
                          onChange={(e) =>
                            setIncidents((list) =>
                              list.map((item) =>
                                item.id === selectedIncident.id
                                  ? { ...item, assignedTeam: e.target.value }
                                  : item,
                              ),
                            )
                          }
                        >
                          {INITIAL_DRILLS.map((d) => (
                            <option key={d.id}>{d.assignedTeam}</option>
                          ))}
                        </select>
                      </dd>
                    </div>
                  </dl>

                  <div className="space-y-3 text-sm">
                    <div className="p-4 rounded-2xl border border-border bg-background/60 space-y-1">
                      <div className="text-xs font-semibold text-muted-foreground">
                        Scenario Summary
                      </div>
                      <p className="leading-relaxed">
                        {selectedIncident.summary}
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl border border-border bg-background/60 space-y-1">
                      <div className="text-xs font-semibold text-primary">
                        Recommended Protocol
                      </div>
                      <p className="leading-relaxed">
                        {selectedIncident.actionGuide}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">
                      Drill actions stay local and do not trigger external
                      dispatches.
                    </span>

                    {selectedIncident.status === "Acknowledged" ? (
                      <Button
                        type="button"
                        disabled
                        variant="outline"
                        className="rounded-xl"
                      >
                        <CircleCheck
                          className="w-4 h-4 mr-2 text-success"
                          aria-hidden="true"
                        />
                        Drill Acknowledged
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        onClick={() => handleAcknowledge(selectedIncident.id)}
                        className="rounded-xl font-semibold"
                      >
                        <CircleCheck
                          className="w-4 h-4 mr-2"
                          aria-hidden="true"
                        />
                        Acknowledge Drill
                      </Button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};

export default EmergencyAlertsSection;
