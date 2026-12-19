import { useReadings } from "../twin/useReadings";
import { nextDeparture, parkingLots, countTime, freshMinutes } from "../twin/observations";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CarFront, Bus, Footprints, MapPin, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SPRING_SNAPPY, SECTION_TRANSITION } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useSomPath } from "@/contexts/SomPathContext";

type TravelMode = "car" | "shuttle" | "walking";

const SHUTTLE_ROUTES = [
  {
    route: "Somnath Railway Station Loop",
    pickup: "Station Forecourt Bay 2",
    schedule: [330, 1290, 15] as const,
    cadence: "Every 15 mins (05:30 AM – 09:30 PM)",
    dropoff: "North Gate Shuttle Plaza",
  },
  {
    route: "Veraval Bus Stand Express",
    pickup: "Platform 4 Pilgrim Stand",
    schedule: [360, 1260, 20] as const,
    cadence: "Every 20 mins (06:00 AM – 09:00 PM)",
    dropoff: "East Gate Promenade",
  },
  {
    route: "Overflow Lot Electric Cart",
    pickup: "Zone A North Parking",
    schedule: [0, 1439, 5] as const,
    cadence: "Continuous 5-min loop",
    dropoff: "South Gate Accessibility Desk",
  },
];

const WALKING_CORRIDORS = [
  {
    name: "Triveni Promenade Approach",
    distance: "420 m · ~6 min walk",
    surface: "Flat stone paving with curb ramps and shaded resting canopies",
    facilities: "Drinking water every 120 m · Help desk at East Gate",
  },
  {
    name: "Seafront Link Corridor",
    distance: "350 m · ~5 min walk",
    surface: "Wide pedestrian walkway closed to motor vehicles during peak hours",
    facilities: "Shoe-stand and washrooms before security screening",
  },
];

const TrafficManagementSection = () => {
  const { navigateToSection } = useSomPath();
  const { zones, pending, error } = useReadings();
  const now = Date.now();
  const [mode, setMode] = useState<TravelMode>("car");

  return (
    <section id="traffic-management" className="py-10 sm:py-14">
      <div className="container mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="liquid-icon-tile-slate" aria-hidden="true">
                <CarFront className="w-5 h-5" />
              </span>
              <Badge variant="outline" className="text-xs font-semibold">
                Staff parking updates
              </Badge>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Traffic, parking & arrival routes
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Counts show the last staff check within {freshMinutes} minutes. Spaces may change. Check signs on arrival. Shuttle times and walking routes are illustrative.
            </p>
          </div>

          {/* Clear Glass Segmented Control with Gliding Pill */}
          <div
            className="liquid-glass-clear rounded-2xl p-1 grid grid-cols-3 sm:flex items-center gap-1 w-full sm:w-auto self-start md:self-auto"
            role="tablist"
            aria-label="Arrival travel mode"
          >
            {(
              [
                { id: "car", label: "Car", icon: CarFront },
                { id: "shuttle", label: "Shuttle", icon: Bus },
                { id: "walking", label: "Walking", icon: Footprints },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(item.id)}
                  className={cn(
                    "relative px-1 sm:px-4 py-2 rounded-xl text-xs font-semibold flex flex-col sm:flex-row justify-center items-center gap-1 sm:gap-2 transition-colors cursor-pointer",
                    active ? "text-primary-foreground" : "text-foreground/75 hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="traffic-mode-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-xl bg-primary shadow-sm"
                    />
                  )}
                  <Icon className="w-4 h-4 relative z-10" aria-hidden="true" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode Content with Smooth Transition */}
        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            variants={SECTION_TRANSITION}
            initial="initial"
            animate="animate"
            exit="exit"
          >
        {mode === "car" && (
          <div className="grid md:grid-cols-3 gap-5">
            {parkingLots.map(zone => {
              const recent = zones.find(z => z.id === zone.id);
              const available = recent ? Math.max(0, zone.capacity - recent.currentCount) : 0;
              const availablePct = Math.round((available / zone.capacity) * 100);
              const isTight = availablePct < 35;
              return (
                <div key={zone.place} className="liquid-glass-dense rounded-3xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-base">{zone.place}</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">{zone.note}</p>
                    </div>
                    {recent && <Badge
                      className={cn(
                        "text-[11px] font-semibold tabular-data",
                        isTight
                          ? "bg-warning/20 text-warning-foreground border-warning/40 dark:text-amber-300"
                          : "bg-success/15 text-success border-success/30",
                      )}
                      variant="outline"
                    >
                      {available === 0 ? "Full" : isTight ? "Limited" : "Available"}
                    </Badge>}
                  </div>

                  {!recent ? <p role="status" className="text-sm text-muted-foreground">{error ? "Updates unavailable. Check signs on arrival." : pending ? "Checking availability…" : "No recent parking count"}</p> :
                  <div className="space-y-1.5 tabular-data" role="status">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Free spaces</span>
                      <span className="font-bold">
                        {available} / {zone.capacity} ({availablePct}%)
                      </span>
                    </div>
                    <div
                      className="h-2.5 rounded-full bg-muted overflow-hidden"
                      role="progressbar"
                      aria-valuenow={availablePct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${zone.place} availability ${availablePct}%`}
                    >
                      <div
                        className={cn(
                          "h-full w-full origin-left rounded-full transition-transform duration-300",
                          isTight ? "bg-warning" : "bg-success",
                        )}
                        style={{ transform: `scaleX(${availablePct / 100})` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">Checked <time dateTime={recent.capturedAt}>{countTime(recent.capturedAt)}</time></p>
                  </div>}

                  <div className="pt-2 border-t border-border flex items-center gap-2 text-xs text-muted-foreground">
                    <MapPin className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                    <span>{zone.walkTime}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {mode === "shuttle" && (
          <div className="grid md:grid-cols-3 gap-5">
            {SHUTTLE_ROUTES.map((shuttle) => (
              <div key={shuttle.route} className="liquid-glass-dense rounded-3xl p-5 space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <Bus className="w-5 h-5 text-accent shrink-0" aria-hidden="true" />
                  <h3 className="font-bold text-base">{shuttle.route}</h3>
                </div>
                <dl className="space-y-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-muted/60">
                    <dt className="text-muted-foreground">Pickup</dt>
                    <dd className="font-semibold mt-0.5">{shuttle.pickup}</dd>
                  </div>
                  <div className="p-2.5 rounded-xl bg-muted/60">
                    <dt className="text-muted-foreground">Departure Schedule (Sample)</dt>
                    <dd className="font-semibold mt-0.5 tabular-data">{shuttle.cadence}</dd>
                    <dd className="text-primary mt-1">Scheduled · {nextDeparture(now, shuttle.schedule)}</dd>
                  </div>
                  <div className="p-2.5 rounded-xl bg-muted/60">
                    <dt className="text-muted-foreground">Drop-off</dt>
                    <dd className="font-semibold mt-0.5">{shuttle.dropoff}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        )}

        {mode === "walking" && (
          <div className="grid md:grid-cols-2 gap-5">
            {WALKING_CORRIDORS.map((corridor) => (
              <div
                key={corridor.name}
                className="liquid-glass-dense rounded-3xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-lg">{corridor.name}</h3>
                    <Badge variant="outline" className="tabular-data">
                      {corridor.distance}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{corridor.surface}</p>
                  <p className="text-xs font-medium text-foreground/85">{corridor.facilities}</p>
                </div>

                <div>
                  <Button
                    type="button"
                    onClick={() => navigateToSection("temple-map", { facilityId: "entry-gate" })}
                    className="rounded-xl font-semibold"
                  >
                    <MapPin className="w-4 h-4 mr-2" aria-hidden="true" />
                    Open Temple Map
                    <ArrowRight className="w-4 h-4 ml-1.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};

export default TrafficManagementSection;
