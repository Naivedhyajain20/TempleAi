import StaffDesk from "../StaffDesk";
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
import { countSites, countTime, crowdSites, freshMinutes } from "../twin/observations";

const AdminOperationsSection = () => {
  const { navigateToSection } = useSomPath();
  const [placeFilter, setPlaceFilter] = useState<"all" | "alerts">("all");

  const updates = useReadings();
  const { zones, readings, error } = updates;
  const current = zones.filter(zone => !zone.id.startsWith("parking-"));
  const alerts = current.filter(zone => zone.status !== "Normal");
  const visiblePlaces = placeFilter === "alerts" ? alerts : current;
  const totalCrowd = current.reduce((sum, zone) => sum + zone.currentCount, 0);
  const [chartZone, setChartZone] = useState("");
  const selected = crowdSites.find(site => site.id === chartZone)
    ?? crowdSites.find(site => readings.some(r => r.zone === site.id))
    ?? crowdSites[0];
  const history = readings.filter(r => r.zone === selected.id).slice(0, 24).reverse()
    .map(row => ({ time: countTime(row.captured_at), visitors: row.people }));
  const threshold = Math.ceil(selected.capacity * .85);
  const peak = Math.max(0, ...history.map(point => point.visitors));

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
                Staff operations
              </Badge>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Queue & crowd operations
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Manage the queue, send visitor notices and publish verified crowd and parking counts.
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

        <StaffDesk updates={updates} />
        {error && (
          <p role="alert">Count updates unavailable. Check your connection and retry.</p>
        )}
        {readings.length > 0 && (
          <details className="liquid-glass-dense rounded-2xl p-5">
            <summary className="font-semibold cursor-pointer">
              Recent count history · {readings.length}{" "}
              {readings.length === 1 ? "reading" : "readings"}
            </summary>
            <div className="mt-3 max-h-52 overflow-auto">
              {readings.map((r) => (
                <div
                  key={r.zone + r.captured_at}
                  className="flex flex-wrap gap-2 justify-between py-2 border-b text-sm"
                >
                  <span>
                    {countSites.find((z) => z.id === r.zone)?.place ?? r.zone}
                  </span>
                  <time dateTime={r.captured_at}>{countTime(r.captured_at)}</time>
                  <strong>{r.people} {r.zone.startsWith("parking-") ? "occupied spaces" : "people"}</strong>
                </div>
              ))}
            </div>
          </details>
        )}
        <div className="space-y-1">
          <h3 className="text-lg font-semibold">Crowd observations</h3>
          <p className="text-sm text-muted-foreground">Counts stay on visitor maps for {freshMinutes} minutes. Capacity thresholds are illustrative.</p>
        </div>
        <div className="campus-stats grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 tabular-data">
          <div className="liquid-glass-dense rounded-2xl p-5 space-y-1">
            <div className="text-xs text-muted-foreground">
              Recent counts
            </div>
            <div className="text-3xl font-bold">
              {current.length ? totalCrowd.toLocaleString() : "—"}
            </div>
            <div className="text-xs text-muted-foreground">
              Sum by zone, excluding parking. Visitors may overlap.
            </div>
          </div>

          <div className="liquid-glass-dense rounded-2xl p-5 space-y-1">
            <div className="text-xs text-muted-foreground">
              High occupancy
            </div>
            <div className="text-3xl font-bold text-destructive">
              {current.length ? current.filter(zone => zone.status === "High Alert").length : "—"}
            </div>
            <div className="text-xs text-muted-foreground">
              At least 85% of capacity
            </div>
          </div>

          <div className="liquid-glass-dense rounded-2xl p-5 space-y-1">
            <div className="text-xs text-muted-foreground">
              Zones at capacity
            </div>
            <div className="text-3xl font-bold">
              {current.length ? current.filter((p) => p.currentCount >= p.capacity).length : "—"}
            </div>
            <div className="text-xs text-muted-foreground">
              At or above 100%
            </div>
          </div>

          <div className="liquid-glass-dense rounded-2xl p-5 space-y-1">
            <div className="text-xs text-muted-foreground">Coverage</div>
            <div className="text-3xl font-bold">{current.length} / {crowdSites.length}</div>
            <div className="text-xs text-muted-foreground">Zones with recent counts</div>
          </div>
        </div>

        <div className="grid xl:grid-cols-12 gap-6 items-stretch">
          <div className="xl:col-span-8 liquid-glass-dense rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Clock3 className="w-4 h-4 text-primary" aria-hidden="true" />
                Recorded counts by place
              </h3>
              <select className="w-full min-w-0 sm:w-auto max-w-full rounded-xl border bg-background px-3 min-h-11 text-sm" aria-label="Count history for" value={selected.id} onChange={e => setChartZone(e.target.value)}>
                {crowdSites.map(site => <option key={site.id} value={site.id}>{site.place}</option>)}
              </select>
            </div>
            {history.length === 0 ? <p className="text-sm text-muted-foreground">No counts recorded here yet.</p> : <>
            <p className="text-sm text-muted-foreground">Latest {history.length} {history.length === 1 ? "reading" : "readings"} · Peak {peak.toLocaleString()} · High occupancy at {threshold.toLocaleString()}</p>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={history}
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
                    minTickGap={35}
                    tick={{ fontSize: 12 }}
                    stroke="currentColor"
                    opacity={0.65}
                  />
                  <YAxis
                    width={42}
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
                    y={threshold}
                    stroke="#ef4444"
                    strokeDasharray="4 4"
                    label={{
                      value: "Alert " + threshold.toLocaleString(),
                      position: "insideTopRight",
                      fill: "#ef4444",
                      fontSize: 11,
                    }}
                  />
                  <Area
                    type="linear"
                    dot={{ r: 3 }}
                    isAnimationActive={false}
                    dataKey="visitors"
                    stroke="#F97316"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#crowdFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            </>}
          </div>

          {/* Time-Stamped Crowd Alerts */}
          <div className="xl:col-span-4 liquid-glass-dense rounded-3xl p-5 sm:p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Bell className="w-4 h-4 text-primary" aria-hidden="true" />
                Occupancy alerts
              </h3>
              <div className="space-y-3">
                {alerts.length === 0 && <p className="text-sm">{current.length ? "No busy zones among the recent counts." : "No recent counts available."}</p>}
                {alerts.map(site => (
                  <div key={site.id} className="p-3.5 rounded-2xl border border-border bg-background/60 space-y-1">
                    <div className="flex flex-wrap justify-between text-sm font-semibold tabular-data gap-2">
                      <span>{site.place}</span>
                      <span className="text-primary">{site.currentCount.toLocaleString()} · {site.status}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {countTime(site.capturedAt)}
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
                Recent counts by place
              </h3>
              <p className="text-xs text-muted-foreground">
                Counts include manual checks and staff-reviewed camera estimates.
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
                  All Places ({current.length})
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
                  {alerts.length}
                  )
                </span>
              </button>
            </div>
          </div>

          {visiblePlaces.length === 0 && <p className="text-sm text-muted-foreground">{updates.pending ? "Checking counts…" : current.length ? "No busy zones." : "No recent counts to display."}</p>}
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
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{item.place}</div>
                      <div className="text-xs text-muted-foreground">
                        {item.zoneGroup} ·{" "}
                        {countTime(item.capturedAt)}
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
                    <div className="flex flex-wrap justify-between gap-1 text-xs">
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
