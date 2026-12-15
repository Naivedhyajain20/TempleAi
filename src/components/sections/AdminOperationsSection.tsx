import { useState } from "react";
import { motion } from "motion/react";
import {
  Users,
  AlertTriangle,
  Bell,
  MapPin,
  Clock3,
  ScanLine,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SPRING_SNAPPY, SPRING_GENTLE } from "@/lib/motion";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { cn } from "@/lib/utils";
import { useSomPath } from "@/contexts/SomPathContext";

import { useReadings } from "../twin/useReadings";
import { HOURLY_CROWD_DATA } from "../twin/observations";

const TIME_ALERTS = [
  {
    time: "19:30",
    place: "Garbhagriha & Main Gate",
    message: "Crowd crossed 4,500 threshold during Sandhya Aarti (5,420 est.)",
    level: "Critical" as const,
  },
  {
    time: "18:00",
    place: "East Entry & Washrooms",
    message: "Evening surge detected (+18% above baseline) — stewards notified",
    level: "Attention" as const,
  },
  {
    time: "12:00",
    place: "Prasad Hall & Main Gate",
    message: "Bhog Aarti peak resolved after North Gate diversion",
    level: "Resolved" as const,
  },
];

const AdminOperationsSection = () => {
  const { navigateToSection } = useSomPath();
  const [placeFilter, setPlaceFilter] = useState<"all" | "alerts">("all");

  const { zones: PLACE_CROWD_DATA, readings, error } = useReadings();
  const totalCrowd = PLACE_CROWD_DATA.filter(
    (z) =>
      z.id !== "parking-north" &&
      Boolean(z.capturedAt) === Boolean(readings.length),
  ).reduce((sum, p) => sum + p.currentCount, 0);
  const metricZones = PLACE_CROWD_DATA.filter(
    (z) => Boolean(z.capturedAt) === Boolean(readings.length),
  );
  const highAlertPlaces = metricZones.filter(
    (p) => p.status === "High Alert",
  ).length;
  const visiblePlaces =
    placeFilter === "alerts"
      ? PLACE_CROWD_DATA.filter((p) => p.status !== "Normal")
      : PLACE_CROWD_DATA;

  return (
    <section id="admin-overview" className="py-10 sm:py-14">
      <div className="container mx-auto px-4 sm:px-6 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="liquid-icon-tile" aria-hidden="true">
                <Users className="w-5 h-5" />
              </span>
              <Badge variant="outline" className="text-xs font-semibold">
                {readings.length ? "Reviewed snapshots" : "Sample dashboard"}
              </Badge>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Crowd estimates by place and time
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Each zone shows its latest confirmed snapshot or a marked sample.
              The hourly trend and capacity limits are illustrative.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigateToSection("crowd-prediction")}
              className="rounded-xl text-xs font-semibold"
            >
              <ScanLine
                className="w-3.5 h-3.5 mr-1.5 text-primary"
                aria-hidden="true"
              />
              CCTV Analyzer
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => navigateToSection("emergency-alerts")}
              className="rounded-xl text-xs font-semibold"
            >
              <ShieldAlert className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
              Safety Alerts
            </Button>
          </div>
        </div>

        {error && (
          <p role="alert">Snapshot history unavailable. Showing sample data.</p>
        )}
        {readings.length > 0 && (
          <details open className="liquid-glass-dense rounded-2xl p-5">
            <summary className="font-semibold cursor-pointer">
              Snapshot history · {readings.length}{" "}
              {readings.length === 1 ? "reading" : "readings"}
            </summary>
            <div className="mt-3 max-h-52 overflow-auto">
              {readings.map((r) => (
                <div
                  key={r.zone + r.captured_at}
                  className="flex flex-wrap gap-2 justify-between py-2 border-b text-sm"
                >
                  <span>
                    {PLACE_CROWD_DATA.find((z) => z.id === r.zone)?.place}
                  </span>
                  <time>{new Date(r.captured_at).toLocaleString()}</time>
                  <strong>{r.people} people</strong>
                </div>
              ))}
            </div>
          </details>
        )}
        <div className="campus-stats grid grid-cols-2 xl:grid-cols-4 tabular-data">
          <div className="liquid-glass-dense rounded-2xl p-5 space-y-1">
            <div className="text-xs text-muted-foreground">
              {readings.length ? "Snapshot counts" : "Sample counts"}
            </div>
            <div className="text-3xl font-bold">
              {totalCrowd.toLocaleString()}
            </div>
            <div className="text-xs text-muted-foreground">
              Sum by zone, excluding parking. Visitors may overlap.
            </div>
          </div>

          <div className="liquid-glass-dense rounded-2xl p-5 space-y-1">
            <div className="text-xs text-muted-foreground">
              {readings.length ? "High snapshot counts" : "High sample counts"}
            </div>
            <div className="text-3xl font-bold text-destructive">
              {highAlertPlaces}
            </div>
            <div className="text-xs text-muted-foreground">
              At least 85% of sample capacity
            </div>
          </div>

          <div className="liquid-glass-dense rounded-2xl p-5 space-y-1">
            <div className="text-xs text-muted-foreground">
              {readings.length
                ? "Reviewed zones at capacity"
                : "Sample zones at capacity"}
            </div>
            <div className="text-3xl font-bold text-success">
              {metricZones.filter((p) => p.currentCount >= p.capacity).length}
            </div>
            <div className="text-xs text-muted-foreground">
              At or above 100%
            </div>
          </div>

          <div className="liquid-glass-dense rounded-2xl p-5 space-y-1">
            <div className="text-xs text-muted-foreground">Sample peak</div>
            <div className="text-3xl font-bold text-primary">19:30</div>
            <div className="text-xs text-muted-foreground">
              Sandhya Aarti (5,420 est.)
            </div>
          </div>
        </div>

        {/* Hourly Crowd Numbers + Time Alerts */}
        <div className="grid xl:grid-cols-12 gap-6 items-stretch">
          <div className="xl:col-span-8 liquid-glass-dense rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Clock3 className="w-4 h-4 text-primary" aria-hidden="true" />
                  Crowd Numbers by Time of Day (with 4,500 Alert Line)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Simulated hourly visitor count across the campus
                </p>
              </div>
              <Badge variant="outline" className="text-xs tabular-data">
                Threshold: 4,500
              </Badge>
            </div>

            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={HOURLY_CROWD_DATA}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="crowdFill" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="#F97316"
                        stopOpacity={0.38}
                      />
                      <stop
                        offset="95%"
                        stopColor="#F97316"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(148,163,184,0.22)"
                  />
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 12 }}
                    stroke="currentColor"
                    opacity={0.65}
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    stroke="currentColor"
                    opacity={0.65}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid rgba(148,163,184,0.3)",
                      backgroundColor: "hsl(var(--card))",
                      color: "hsl(var(--foreground))",
                      fontSize: "12px",
                    }}
                  />
                  <ReferenceLine
                    y={4500}
                    stroke="#ef4444"
                    strokeDasharray="4 4"
                    label={{
                      value: "Alert 4,500",
                      position: "insideTopRight",
                      fill: "#ef4444",
                      fontSize: 11,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="visitors"
                    stroke="#F97316"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#crowdFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Time-Stamped Crowd Alerts */}
          <div className="xl:col-span-4 liquid-glass-dense rounded-3xl p-5 sm:p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Bell className="w-4 h-4 text-primary" aria-hidden="true" />
                Sample surge alerts
              </h3>
              <div className="space-y-3">
                {TIME_ALERTS.map((a, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl border border-border bg-background/60 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs tabular-data">
                      <span className="font-bold">
                        {a.time} · {a.place}
                      </span>
                      <span
                        className={cn(
                          "font-semibold",
                          a.level === "Critical"
                            ? "text-red-500"
                            : a.level === "Attention"
                              ? "text-amber-500"
                              : "text-success",
                        )}
                      >
                        {a.level}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {a.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => navigateToSection("emergency-alerts")}
              className="w-full rounded-xl justify-between text-xs font-semibold"
            >
              <span>Manage Safety Drills</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Place-by-Place Crowd Breakdown (Main Gate, Washrooms, Garbhagriha, etc.) */}
        <div className="liquid-glass-dense rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
                Crowd by Place (Main Gate, Washrooms &amp; Campus Zones)
              </h3>
              <p className="text-xs text-muted-foreground">
                Latest estimates against sample zone capacities
              </p>
            </div>

            <div className="place-filters liquid-glass-clear rounded-xl p-1 flex items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => setPlaceFilter("all")}
                className={cn(
                  "relative px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer",
                  placeFilter === "all"
                    ? "text-primary-foreground"
                    : "text-foreground/75 hover:text-foreground",
                )}
              >
                {placeFilter === "all" && (
                  <motion.span
                    layoutId="admin-place-filter"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-lg bg-primary"
                  />
                )}
                <span className="relative z-10">
                  All Places ({PLACE_CROWD_DATA.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPlaceFilter("alerts")}
                className={cn(
                  "relative px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer",
                  placeFilter === "alerts"
                    ? "text-slate-950"
                    : "text-foreground/75 hover:text-foreground",
                )}
              >
                {placeFilter === "alerts" && (
                  <motion.span
                    layoutId="admin-place-filter"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-lg bg-amber-500"
                  />
                )}
                <span className="relative z-10">
                  Busy / Alerts (
                  {PLACE_CROWD_DATA.filter((p) => p.status !== "Normal").length}
                  )
                </span>
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visiblePlaces.map((item) => {
              const pct = Math.round((item.currentCount / item.capacity) * 100);
              const isHigh = item.status === "High Alert";
              const isBusy = item.status === "Busy";
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl border border-border bg-background/60 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{item.place}</div>
                      <div className="text-xs text-muted-foreground">
                        {item.zoneGroup} ·{" "}
                        {item.capturedAt
                          ? "Snapshot · " +
                            new Date(item.capturedAt).toLocaleString()
                          : "Sample"}
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[11px] font-semibold shrink-0",
                        isHigh
                          ? "border-red-500/40 text-red-600 dark:text-red-300 bg-red-500/10"
                          : isBusy
                            ? "border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10"
                            : "border-emerald-500/40 text-emerald-700 dark:text-emerald-300 bg-emerald-500/10",
                      )}
                    >
                      {isHigh ? (
                        <AlertTriangle
                          className="w-3 h-3 mr-1"
                          aria-hidden="true"
                        />
                      ) : (
                        <CheckCircle2
                          className="w-3 h-3 mr-1"
                          aria-hidden="true"
                        />
                      )}
                      {item.status}
                    </Badge>
                  </div>

                  <div className="space-y-1.5 tabular-data">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-base">
                        {item.currentCount.toLocaleString()}{" "}
                        <span className="text-xs font-normal text-muted-foreground">
                          / {item.capacity.toLocaleString()}
                        </span>
                      </span>
                      <span className="font-semibold">{pct}% full</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: Math.min(1, pct / 100) }}
                        transition={SPRING_GENTLE}
                        className={cn(
                          "h-full w-full origin-left rounded-full",
                          isHigh
                            ? "bg-red-500"
                            : isBusy
                              ? "bg-amber-500"
                              : "bg-emerald-500",
                        )}
                      />
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground flex items-center justify-between pt-1">
                    <span>Flow: {item.flowRate}</span>
                  </div>

                  {item.alertText && (
                    <div className="text-xs p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-foreground/90">
                      {item.alertText}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default AdminOperationsSection;
