import { HOURLY_CROWD_DATA, PLACE_CROWD_DATA } from "./observations";
import { places } from "./places";
export const density = ["#198653", "#f6cf35", "#f17c22", "#c33328", "#858892"];
export const history = HOURLY_CROWD_DATA;
export function snapshot(
  hour: number,
  festival: boolean,
  records = PLACE_CROWD_DATA,
) {
  const factor = (history[hour].visitors / 4285) * (festival ? 1.35 : 1);
  const zones = places
    .filter((p) => p.zone || p.id === "waiting")
    .map((p) => {
      const record = records.find((z) => z.id === p.zone);
      const capacity = record?.capacity ?? 420;
      const count = record?.capturedAt
        ? record.currentCount
        : Math.round((record?.currentCount ?? 273) * factor);
      const load = count / capacity;
      return {
        p,
        capacity,
        count,
        capturedAt: record?.capturedAt,
        load,
        color: density[load < 0.4 ? 0 : load < 0.65 ? 1 : load < 0.85 ? 2 : 3],
      };
    });
  // Inverse-distance regression on simulated times, including the current observation.
  const times = history.map(
    (h) => Number(h.time.slice(0, 2)) + Number(h.time.slice(3)) / 60,
  );
  const weights = times.map((t) => 1 / (0.1 + (t - times[hour] - 1) ** 2));
  const forecast = Math.round(
    (history.reduce((n, h, i) => n + h.visitors * weights[i], 0) /
      weights.reduce((a, b) => a + b)) *
      (festival ? 1.35 : 1),
  );
  return {
    zones,
    forecast,
    wait: Math.ceil(zones.find((z) => z.p.id === "waiting")!.count / 12),
  };
}
