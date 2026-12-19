export interface PlaceCrowd {
  capturedAt?: string;
  id: string;
  place: string;
  zoneGroup: string;
  currentCount: number;
  capacity: number;
  flowRate: string;
  status: "Normal" | "Busy" | "High Alert";
  alertText?: string;
}

const locations = [
  ["main-gate", "Main Gate (East Entry)", "Entry & Security", 1600, 0.79],
  ["garbhagriha", "Garbhagriha & Main Mandapa", "Sacred Core", 1350, 0.75],
  ["washrooms", "Washrooms (East & North Blocks)", "Amenities", 300, 0.59],
  [
    "prasad-hall",
    "Prasad Counter & Dining Hall",
    "Service Pavilion",
    800,
    0.55,
  ],
  ["water-plaza", "Drinking Water & Shaded Plaza", "Rest Area", 900, 0.39],
  ["parking-north", "North Parking Zone A", "Arrival & Traffic", 500, 0.68],
  ["south-exit", "South Exit Corridor", "Exit Flow", 1000, 0.34],
] as const;

export const parkingLots = [
  {
    id: "parking-north",
    place: "Zone A · North Pilgrim Lot",
    capacity: 500,
    walkTime: "6 min walk to North Gate",
    note: "Cars, SUVs & family vans",
  },
  {
    id: "parking-east",
    place: "Zone B · East Two-Wheeler Bay",
    capacity: 240,
    walkTime: "3 min walk to East Gate",
    note: "Two-wheelers & cycles",
  },
  {
    id: "parking-drop",
    place: "Zone C · Senior & Priority Drop",
    capacity: 60,
    walkTime: "2 min step-free ramp to South Gate",
    note: "Wheelchair & senior drop-off",
  },
];

export const crowdSites = locations
  .filter(([id]) => id !== "parking-north")
  .map(([id, place, zoneGroup, capacity]) => ({
    id,
    place,
    zoneGroup,
    capacity,
  }));

export const countSites = [
  ...crowdSites,
  ...parkingLots.map((lot) => ({ ...lot, zoneGroup: "Parking" })),
];

export type Reading = { zone: string; captured_at: string; people: number };
export const freshMinutes = 15;

export function countTime(iso: string) {
  return (
    new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    }) + " IST"
  );
}

// The API sorts newest first. A reported zero is distinct from an unreported zone.
export function currentCounts(readings: Reading[], now: number) {
  return countSites.flatMap((site) => {
    const row = readings.find((item) => item.zone === site.id);
    if (!row || Date.parse(row.captured_at) <= now - freshMinutes * 60000)
      return [];
    const load = row.people / site.capacity;
    const status: PlaceCrowd["status"] =
      load >= 0.85 ? "High Alert" : load >= 0.65 ? "Busy" : "Normal";
    return [
      {
        ...site,
        currentCount: row.people,
        capturedAt: row.captured_at,
        status,
      },
    ];
  });
}

const schedule = [
  ["06:00", 1250],
  ["08:00", 2480],
  ["10:00", 3920],
  ["12:00", 5180],
  ["14:00", 3100],
  ["16:00", 3450],
  ["18:00", 4760],
  ["19:30", 5420],
  ["21:00", 2150],
] as const;

export const threshold = 4500;
export const interval = 15000;
export const start = Date.now();
const visitSeed = Math.random() * 10000;

// Keep one scenario across routes, with gradual changes within a visit.
export function simulate(tick: number, seed = visitSeed) {
  const wave = (index: number) =>
    0.16 * Math.sin(seed + index * 13.7 + tick / 5) +
    0.07 * Math.cos(seed * 3 + index * 7.3 + tick / 2);
  const occupied = (capacity: number, base: number, i: number) =>
    Math.round(capacity * Math.min(1, base + wave(i)));
  const zones = locations.map(
    ([id, place, zoneGroup, capacity, base], i): PlaceCrowd => {
      const currentCount = occupied(capacity, base, i);
      const ratio = currentCount / capacity;
      const rate = Math.ceil(
        currentCount / (16 + 5 * Math.sin(seed + i + tick / 4)),
      );
      return {
        id,
        place,
        zoneGroup,
        capacity,
        currentCount,
        status:
          ratio >= 0.85 ? "High Alert" : ratio >= 0.65 ? "Busy" : "Normal",
        flowRate:
          rate + (id === "parking-north" ? " vehicles/min" : " visitors/min"),
        alertText:
          ratio >= 0.65
            ? Math.round(ratio * 100) + "% of sample capacity"
            : undefined,
      };
    },
  );
  const history = schedule.map(([time, baseline], i) => ({
    time,
    visitors: Math.round(baseline * (1 + wave(i + 10))),
    threshold,
  }));
  const parking = [
    zones[5].currentCount,
    occupied(240, 0.52, 7),
    occupied(60, 0.66, 8),
  ];
  return { zones, history, parking, waiting: occupied(420, 0.62, 9) };
}

export function nextDeparture(
  now: number,
  [first, last, frequency]: readonly [number, number, number],
) {
  const minute = (Math.floor(now / 60000) + 330) % 1440;
  const departure =
    first + Math.max(0, Math.ceil((minute - first) / frequency)) * frequency;
  const tomorrow = departure > last;
  const time = tomorrow ? first : departure;
  const clock = [Math.floor(time / 60), time % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  return (
    clock +
    " IST" +
    (tomorrow
      ? " tomorrow"
      : time === minute
        ? " · now"
        : " · in " + (time - minute) + " min")
  );
}
