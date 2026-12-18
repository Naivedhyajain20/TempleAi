import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSomPath } from "@/contexts/SomPathContext";
import { api } from "@/lib/api";
import { useSimulation } from "./useSimulation";

type Reading = { zone: string; captured_at: string; people: number };
const empty: Reading[] = [];
export function useReadings() {
  const { user, portalMode } = useSomPath();
  const staff = portalMode === "admin" && user?.role === "admin";
  const queryKey = ["readings"];
  const cache = useQueryClient();
  const query = useQuery({
    queryKey,
    retry: 0,
    refetchInterval: 15000,
    queryFn: () => api<Reading[]>("readings"),
  });
  const simulation = useSimulation();
  const readings = query.data ?? empty;
  const zones = useMemo(
    () =>
      simulation.zones.map((zone) => {
        const latest = readings.find((r) => r.zone === zone.id);
        if (!latest) return zone;
        const ratio = latest.people / zone.capacity;
        const status: typeof zone.status =
          ratio >= 0.85 ? "High Alert" : ratio >= 0.65 ? "Busy" : "Normal";
        return {
          ...zone,
          status,
          currentCount: latest.people,
          flowRate: "Single snapshot",
          alertText:
            ratio >= 0.65
              ? "Review crowd level with on-site staff."
              : undefined,
          capturedAt: latest.captured_at,
        };
      }),
    [readings, simulation],
  );
  async function publish(row: Reading) {
    if (!staff || query.isError || query.isPending)
      throw Error("Readings unavailable.");
    await api("publish", row);
    await cache.invalidateQueries({ queryKey });
  }
  return { ...simulation, zones, readings, publish, error: query.isError };
}
