interface HourlyPoint {
  time: string;
  visitors: number;
  threshold: number;
  alertNote: string;
}

export const HOURLY_CROWD_DATA: HourlyPoint[] = [
  {
    time: "06:00",
    visitors: 1250,
    threshold: 4500,
    alertNote: "Mangal Aarti — Normal",
  },
  {
    time: "08:00",
    visitors: 2480,
    threshold: 4500,
    alertNote: "Steady morning inflow",
  },
  {
    time: "10:00",
    visitors: 3920,
    threshold: 4500,
    alertNote: "Approaching peak",
  },
  {
    time: "12:00",
    visitors: 5180,
    threshold: 4500,
    alertNote: "Alert: Bhog Aarti Surge",
  },
  {
    time: "14:00",
    visitors: 3100,
    threshold: 4500,
    alertNote: "Post-noon easing",
  },
  {
    time: "16:00",
    visitors: 3450,
    threshold: 4500,
    alertNote: "Normal afternoon flow",
  },
  {
    time: "18:00",
    visitors: 4760,
    threshold: 4500,
    alertNote: "Alert: Evening Rush",
  },
  {
    time: "19:30",
    visitors: 5420,
    threshold: 4500,
    alertNote: "Alert: Sandhya Aarti Peak",
  },
  {
    time: "21:00",
    visitors: 2150,
    threshold: 4500,
    alertNote: "Shayan Aarti — Clearing",
  },
];

interface PlaceCrowd {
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

export const PLACE_CROWD_DATA: PlaceCrowd[] = [
  {
    id: "main-gate",
    place: "Main Gate (East Entry)",
    zoneGroup: "Entry & Security",
    currentCount: 1420,
    capacity: 1600,
    flowRate: "64 visitors/min",
    status: "High Alert",
    alertText: "89% capacity — divert new arrivals to North Gate",
  },
  {
    id: "garbhagriha",
    place: "Garbhagriha & Main Mandapa",
    zoneGroup: "Sacred Core",
    currentCount: 1180,
    capacity: 1350,
    flowRate: "52 visitors/min",
    status: "High Alert",
    alertText: "87% capacity — hold queue release for 3 mins",
  },
  {
    id: "washrooms",
    place: "Washrooms (East & North Blocks)",
    zoneGroup: "Amenities",
    currentCount: 215,
    capacity: 300,
    flowRate: "18 visitors/min",
    status: "Busy",
    alertText: "72% occupancy — East block busiest",
  },
  {
    id: "prasad-hall",
    place: "Prasad Counter & Dining Hall",
    zoneGroup: "Service Pavilion",
    currentCount: 490,
    capacity: 800,
    flowRate: "34 visitors/min",
    status: "Normal",
  },
  {
    id: "water-plaza",
    place: "Drinking Water & Shaded Plaza",
    zoneGroup: "Rest Area",
    currentCount: 310,
    capacity: 900,
    flowRate: "22 visitors/min",
    status: "Normal",
  },
  {
    id: "parking-north",
    place: "North Parking Zone A",
    zoneGroup: "Arrival & Traffic",
    currentCount: 410,
    capacity: 500,
    flowRate: "19 vehicles/min",
    status: "Busy",
    alertText: "82% full — open overflow shuttle bay",
  },
  {
    id: "south-exit",
    place: "South Exit Corridor",
    zoneGroup: "Exit Flow",
    currentCount: 260,
    capacity: 1000,
    flowRate: "48 visitors/min",
    status: "Normal",
  },
];
