import { revealPreview } from "@/lib/revealPreview";
import { useState, useEffect, useMemo } from "react";
import {
  Map,
  Box,
  Layers3,
  Search,
  MapPin,
  Navigation,
  AlertCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Temple3D from "@/components/Temple3D";
import {
  MapContainer,
  TileLayer,
  Circle,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import { cn } from "@/lib/utils";
import { useSomPath } from "@/contexts/SomPathContext";

import { categories, places } from "../twin/places";
import { countTime, freshMinutes } from "../twin/observations";
import { useReadings } from "../twin/useReadings";

const createPinIcon = (color: string, active: boolean) =>
  L.divIcon({
    className: "sompath-map-pin",
    html: `<div style="width:${active ? 22 : 16}px;height:${active ? 22 : 16}px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.4);"></div>`,
    iconSize: [active ? 22 : 16, active ? 22 : 16],
    iconAnchor: [active ? 11 : 8, active ? 11 : 8],
  });

function MapViewportController({
  center,
  zoom,
}: {
  center: [number, number];
  zoom: number;
}) {
  const map = useMap();
  const [lat, lng] = center;
  useEffect(() => {
    map.flyTo([lat, lng], zoom, {
      duration: 0.65,
      animate: !matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
  }, [lat, lng, zoom, map]);
  useEffect(() => {
    const el = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);
  return null;
}

const TempleMapSection = () => {
  const { selectedFacilityId, setSelectedFacilityId, portalMode, language } =
    useSomPath();
  const [viewMode, setViewMode] = useState<"2d" | "3d">("3d");
  const [showOverlay, setShowOverlay] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [userLocation, setUserLocation] = useState<[number, number] | null>(
    null,
  );
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [tileError, setTileError] = useState(false);

  const { zones, error, pending } = useReadings();
  // Project the illustrative model onto the campus at its shrine anchor.
  const CAMPUS_FACILITIES = useMemo(
    () =>
      places.map((p) => {
        const zone = zones.find((z) => z.id === p.zone);
        const [x, , z] = p.position;
        const coords: [number, number] = [
          20.88802 - z / 111320,
          70.40122 + (x + 20) / 104000,
        ];
        const intensity = zone ? zone.currentCount / zone.capacity : null;
        return {
          id: p.id,
          name: p.labels[language],
          category: categories[p.category],
          description: p.description,
          coords,
          intensity,
          count: zone ? zone.currentCount + (zone.id === "parking-north" ? " occupied spaces" : " people") : null,
          source: zone ? countTime(zone.capturedAt) : null,
          crowdLevel: !zone
            ? "—"
            : zone.status === "High Alert"
              ? "High"
              : zone.status === "Busy"
                ? "Moderate"
                : "Low",
          color: !zone
            ? "#64748b"
            : zone.status === "High Alert"
              ? "#ef4444"
              : zone.status === "Busy"
                ? "#f59e0b"
                : "#10b981",
        };
      }),
    [zones, language],
  );
  const mapCounts = CAMPUS_FACILITIES.filter(
    (p) => p.intensity !== null,
  );
  const activeFacilityId = selectedFacilityId || "sanctum";

  const filteredFacilities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q)
      return [...CAMPUS_FACILITIES].sort(
        (a, b) =>
          Number(b.id === activeFacilityId) - Number(a.id === activeFacilityId),
      );
    return CAMPUS_FACILITIES.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q),
    );
  }, [searchQuery, CAMPUS_FACILITIES, activeFacilityId]);

  const selectedFacility =
    CAMPUS_FACILITIES.find((f) => f.id === activeFacilityId) ??
    CAMPUS_FACILITIES[0];

  const handleSelectFacility = (id: string) => {
    setUserLocation(null);
    setLocationNotice(null);
    setSelectedFacilityId(id);
  };

  const handleLocateMe = () => {
    setLocationNotice(null);
    if (!navigator.geolocation) {
      setLocationNotice("Geolocation is not supported by this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        setLocationNotice("Location updated on 2D map.");
      },
      () => {
        setLocationNotice(
          "Location access denied or unavailable. Showing campus map.",
        );
      },
      { timeout: 6000 },
    );
  };

  const mapCenter: [number, number] = userLocation ?? selectedFacility.coords;

  const toolbar = (
    <div
      className={cn(
        "map-toolbar sticky top-[78px] z-30 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-1.5 shadow-sm",
        portalMode === "admin" && "xl:top-3",
      )}
    >
      <div
        role="group"
        aria-label="Map view"
        className="flex flex-1 sm:flex-none items-center gap-1 rounded-xl bg-muted p-1"
      >
        {(["2d", "3d"] as const).map((mode) => {
          const Icon = mode === "2d" ? Map : Box;
          return (
            <Button
              key={mode}
              type="button"
              aria-pressed={viewMode === mode}
              variant={viewMode === mode ? "default" : "ghost"}
              className="h-11 flex-1 rounded-lg gap-2 sm:min-w-32"
              onClick={() => {
                if (viewMode === mode) return;
                setViewMode(mode);
                setTileError(false);
                document
                  .getElementById("temple-map")
                  ?.scrollIntoView({ block: "start" });
              }}
            >
              <Icon size={17} aria-hidden="true" />
              {mode === "2d" ? "2D Map" : "3D Model"}
            </Button>
          );
        })}
      </div>
      {viewMode === "2d" && (
        <div className="flex w-full items-center gap-1 sm:ml-auto sm:w-auto">
          <Button
            type="button"
            aria-pressed={showOverlay}
            variant={showOverlay ? "secondary" : "ghost"}
            className="flex-1 gap-2 rounded-lg"
            onClick={() => setShowOverlay((v) => !v)}
          >
            <Layers3 size={16} aria-hidden="true" />
            Crowd overlay
            <span className="text-xs">{showOverlay ? "On" : "Off"}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            className="gap-2 rounded-lg"
            onClick={handleLocateMe}
          >
            <Navigation size={16} aria-hidden="true" />
            Locate
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <section
      id="temple-map"
      className="scroll-mt-20 px-2 sm:px-5 max-w-[1700px] mx-auto space-y-3"
    >
      {toolbar}
      <div role="status" className="px-2 text-sm text-muted-foreground">
        {error ? "Count updates unavailable. Check the connection." : pending ? "Checking updates…" :
          mapCounts.length ? (
            <details>
              <summary className="cursor-pointer py-2 font-semibold">Staff counts · {mapCounts.length} {mapCounts.length === 1 ? "location" : "locations"} in the last {freshMinutes} minutes</summary>
              <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 py-2">
                {mapCounts.map(facility => <li key={facility.id}>
                  <button type="button" className="text-left rounded-xl p-3 bg-card border w-full text-foreground" onClick={() => handleSelectFacility(facility.id)}>
                    <span className="font-semibold">{facility.name} · {facility.count}</span>
                    <span className="block text-xs text-muted-foreground">{facility.source}</span>
                  </button>
                </li>)}
              </ul>
              <p className="text-xs">Capacity thresholds and map positions are illustrative. Follow posted signs.</p>
            </details>
          ) : "No staff counts in the last " + freshMinutes + " minutes."}
      </div>
      {locationNotice && viewMode === "2d" && (
        <p className="text-sm px-2" role="status">
          {locationNotice}
        </p>
      )}
      {viewMode === "3d" ? (
        <Temple3D
          dashboard
          selectedHotspotId={selectedFacilityId}
          onSelectHotspot={(p) => setSelectedFacilityId(p?.id ?? null)}
          className="h-[clamp(29rem,68dvh,46rem)] sm:h-[clamp(23rem,72dvh,52rem)]"
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <span className="liquid-icon-tile" aria-hidden="true">
                  <Map className="w-5 h-5" />
                </span>
                <Badge variant="outline" className="text-xs font-semibold">
                  Illustrative positions. Follow on-site signs.
                </Badge>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Campus Map &amp; 3D Temple
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full bg-emerald-500"
                  aria-hidden="true"
                />
                Low
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full bg-amber-500"
                  aria-hidden="true"
                />
                Moderate
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full bg-red-500"
                  aria-hidden="true"
                />
                High
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[20rem_minmax(0,1fr)] gap-3">
            <div className="flex min-w-0 flex-col lg:h-[640px] rounded-2xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-sm flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
                  Campus Directory
                </span>
                <span className="text-muted-foreground tabular-data">
                  {filteredFacilities.length} places
                </span>
              </div>

              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search gates, water, prasad..."
                  aria-label="Search temple facilities"
                  className="pl-8 h-9 text-xs bg-background/70"
                />
              </div>

              {filteredFacilities.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-border text-center space-y-2 text-xs">
                  <div className="font-semibold">No matching facilities</div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setSearchQuery("")}
                  >
                    Clear Search
                  </Button>
                </div>
              ) : (
                <div className="max-h-56 sm:max-h-64 lg:max-h-none lg:flex-1 overflow-y-auto space-y-1.5 pr-1">
                  {filteredFacilities.map((facility) => {
                    const selected = facility.id === activeFacilityId;
                    return (
                      <button
                        key={facility.id}
                        type="button"
                        onClick={() => { handleSelectFacility(facility.id); revealPreview("facility-map"); }}
                        className={cn(
                          "w-full text-left p-3 rounded-xl border transition-colors cursor-pointer",
                          selected
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background/55 border-border/60 hover:border-primary/40",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-xs truncate">
                            {facility.name}
                          </span>
                          <span className="text-[10px] font-semibold opacity-80 shrink-0">
                            {facility.crowdLevel}
                          </span>
                        </div>
                        <p
                          className={cn(
                            "text-[11px] mt-1 line-clamp-2",
                            selected
                              ? "text-primary-foreground/85"
                              : "text-muted-foreground",
                          )}
                        >
                          {facility.count ? facility.count + " · " + facility.source : facility.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <div id="facility-map" className="scroll-mt-56 relative isolate z-0 min-w-0 overflow-hidden rounded-2xl border border-border h-[clamp(18rem,60dvh,32rem)] lg:h-[640px]">
              {tileError ? (
                <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-muted/40">
                  <AlertCircle
                    className="w-8 h-8 text-warning"
                    aria-hidden="true"
                  />
                  <div className="font-semibold text-sm">
                    Map tiles could not be loaded
                  </div>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    Switch to the 3D Model view or pick a facility from the
                    directory.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setViewMode("3d")}
                  >
                    Switch to 3D View
                  </Button>
                </div>
              ) : (
                <MapContainer
                  center={selectedFacility.coords}
                  zoom={18}
                  style={{ height: "100%", width: "100%" }}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    eventHandlers={{
                      tileerror: () => setTileError(true),
                    }}
                  />
                  <MapViewportController center={mapCenter} zoom={18} />

                  {showOverlay &&
                    mapCounts.map((z) => {
                      const color =
                        z.intensity >= 0.85
                          ? "#ef4444"
                          : z.intensity >= 0.65
                            ? "#f59e0b"
                            : "#10b981";
                      return (
                        <Circle
                          key={z.id}
                          center={z.coords}
                          radius={12 + Math.min(z.intensity, 1) * 14}
                          pathOptions={{
                            color,
                            fillColor: color,
                            fillOpacity: 0.35,
                            weight: 2,
                          }}
                        >
                          <Popup>
                            <div className="text-xs font-semibold">
                              {z.name}
                            </div>
                            <div className="text-[11px]">{z.count} · {z.source}</div>
                          </Popup>
                        </Circle>
                      );
                    })}

                  {CAMPUS_FACILITIES.map((f) => (
                    <Marker
                      key={f.id}
                      position={f.coords}
                      icon={createPinIcon(f.color, f.id === activeFacilityId)}
                      eventHandlers={{
                        click: () => handleSelectFacility(f.id),
                      }}
                    >
                      <Popup>
                        <div className="text-xs space-y-0.5">
                          <div className="font-bold">{f.name}</div>
                          <div>{f.description}</div>
                          {f.count && <div>{f.count} · {f.source}</div>}
                        </div>
                      </Popup>
                    </Marker>
                  ))}

                  {userLocation && (
                    <Marker
                      position={userLocation}
                      icon={createPinIcon("#2563eb", true)}
                    >
                      <Popup>Your current location</Popup>
                    </Marker>
                  )}
                </MapContainer>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default TempleMapSection;
