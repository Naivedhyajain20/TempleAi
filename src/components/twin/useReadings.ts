import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSomPath } from "@/contexts/SomPathContext";
import { supabase } from "@/integrations/supabase/client";
import { PLACE_CROWD_DATA } from "./observations";

type Reading = { zone: string; captured_at: string; people: number };
const demoKey = "sompath.demo.readings.v1";
const empty: Reading[] = [];
function getDemo(): Reading[] {
  return JSON.parse(localStorage.getItem(demoKey) || "[]");
}
export function useReadings() {
  const { user, portalMode } = useSomPath();
  const staff = portalMode === "admin" && user?.role === "admin";
  const demo = import.meta.env.DEV && user?.authMethod === "guest";
  const queryKey = ["readings", staff ? user.id : null];
  const cache = useQueryClient();
  const query = useQuery({
    queryKey,
    enabled: staff,
    retry: 0,
    refetchInterval: 30000,
    queryFn: async (): Promise<Reading[]> => {
      if (demo) return getDemo();
      const { data, error } = await supabase
        .from("zone_readings")
        .select("zone,captured_at,people")
        .order("captured_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });
  const readings = staff ? (query.data ?? empty) : empty;
  const zones = useMemo(
    () =>
      PLACE_CROWD_DATA.map((zone) => {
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
    [readings],
  );
  async function publish(row: Reading) {
    if (!staff || query.isError || query.isPending)
      throw Error("Readings unavailable.");
    const recent = demo ? getDemo() : readings;
    if (
      recent.some(
        (r) =>
          r.zone === row.zone &&
          Date.parse(r.captured_at) >= Date.parse(row.captured_at),
      )
    )
      throw Error("This zone already has a reading for this time or later.");
    if (demo)
      localStorage.setItem(
        demoKey,
        JSON.stringify(
          [row, ...recent]
            .sort(
              (a, b) => Date.parse(b.captured_at) - Date.parse(a.captured_at),
            )
            .slice(0, 200),
        ),
      );
    else {
      const { error } = await supabase.from("zone_readings").insert(row);
      if (error)
        throw Error(
          "Could not save this reading. Check staff access and capture time.",
        );
    }
    await cache.invalidateQueries({ queryKey });
  }
  return { zones, readings, publish, error: query.isError };
}
