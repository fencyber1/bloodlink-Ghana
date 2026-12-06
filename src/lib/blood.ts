export const BLOOD_TYPES = [
  "O-",
  "O+",
  "A-",
  "A+",
  "B-",
  "B+",
  "AB-",
  "AB+",
] as const;

export type BloodType = (typeof BLOOD_TYPES)[number];

/**
 * Which recipient types a unit of each donor blood type can be given to
 * (red cell compatibility).
 */
const CAN_GIVE_TO: Record<BloodType, BloodType[]> = {
  "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
  "O+": ["O+", "A+", "B+", "AB+"],
  "A-": ["A-", "A+", "AB-", "AB+"],
  "A+": ["A+", "AB+"],
  "B-": ["B-", "B+", "AB-", "AB+"],
  "B+": ["B+", "AB+"],
  "AB-": ["AB-", "AB+"],
  "AB+": ["AB+"],
};

/** Every donor type that can donate to `recipient`. */
export function compatibleDonorTypes(recipient: string): string[] {
  return BLOOD_TYPES.filter((d) =>
    CAN_GIVE_TO[d].includes(recipient as BloodType),
  );
}

export function canDonateTo(donor: string, recipient: string): boolean {
  return CAN_GIVE_TO[donor as BloodType]?.includes(recipient as BloodType) ?? false;
}

/** Tailwind classes for a blood type pill. */
export function bloodTypeClass(type: string): string {
  switch (type) {
    case "O-":
      return "bg-rose-100 text-rose-700 ring-rose-200";
    case "O+":
      return "bg-red-100 text-red-700 ring-red-200";
    case "A-":
      return "bg-orange-100 text-orange-700 ring-orange-200";
    case "A+":
      return "bg-amber-100 text-amber-700 ring-amber-200";
    case "B-":
      return "bg-sky-100 text-sky-700 ring-sky-200";
    case "B+":
      return "bg-blue-100 text-blue-700 ring-blue-200";
    case "AB-":
      return "bg-violet-100 text-violet-700 ring-violet-200";
    case "AB+":
      return "bg-purple-100 text-purple-700 ring-purple-200";
    default:
      return "bg-zinc-100 text-zinc-700 ring-zinc-200";
  }
}

export const GHANA_REGIONS = [
  "Greater Accra",
  "Ashanti",
  "Northern",
  "Western",
  "Western North",
  "Eastern",
  "Central",
  "Volta",
  "Upper East",
  "Upper West",
  "Bono",
  "Bono East",
  "Ahafo",
  "Savannah",
  "North East",
] as const;

export const CITIES: Record<string, string[]> = {
  "Greater Accra": [
    "Accra",
    "Tema",
    "Madina",
    "Teshie",
    "Nungua",
    "Kasoa",
    "Dodowa",
    "Oyibi",
  ],
  Ashanti: ["Kumasi", "Obuasi", "Ejisu", "Mampong", "Konongo", "Bekwai"],
  Northern: ["Tamale", "Yendi", "Savelugu", "Bimbilla", "Gushegu"],
  Western: ["Takoradi", "Sekondi", "Tarkwa", "Axim", "Agona Nkwanta"],
  "Western North": ["Sefwi Wiawso", "Bibiani", "Juaboso"],
  Eastern: ["Koforidua", "Nsawam", "Mpraeso", "Akim Oda", "Somanya"],
  Central: ["Cape Coast", "Winneba", "Swedru", "Elmina", "Assin Fosu"],
  Volta: ["Ho", "Hohoe", "Keta", "Aflao", "Sogakope"],
  "Upper East": ["Bolgatanga", "Bawku", "Navrongo", "Zebilla"],
  "Upper West": ["Wa", "Lawra", "Tumu", "Nandom"],
  Bono: ["Sunyani", "Berekum", "Dormaa Ahenkro", "Wamfie"],
  "Bono East": ["Techiman", "Kintampo", "Atebubu"],
  Ahafo: ["Goaso", "Bechem", "Hwidiem"],
  Savannah: ["Damongo", "Bole", "Salaga"],
  "North East": ["Nalerigu", "Gambaga", "Walewale"],
};

/** Every town in `CITIES`, flattened for searchable selects. */
export const ALL_CITIES: string[] = [
  ...new Set(GHANA_REGIONS.flatMap((r) => CITIES[r] ?? [])),
];

/**
 * Approximate coordinates (lat, lng) for every town in `CITIES`, used to rank
 * matches by real travel distance. Values are good to a few kilometres — plenty
 * for "nearest donor first" ordering.
 */
export const CITY_COORDS: Record<string, readonly [number, number]> = {
  // Greater Accra
  Accra: [5.6037, -0.187],
  Tema: [5.6699, -0.0166],
  Madina: [5.6684, -0.1665],
  Teshie: [5.5833, -0.1],
  Nungua: [5.6, -0.0833],
  Kasoa: [5.5333, -0.4167],
  Dodowa: [5.8833, -0.1167],
  Oyibi: [5.7333, -0.1],
  // Ashanti
  Kumasi: [6.6885, -1.6244],
  Obuasi: [6.2, -1.6667],
  Ejisu: [6.72, -1.47],
  Mampong: [7.0667, -1.4],
  Konongo: [6.6167, -1.2167],
  Bekwai: [6.45, -1.5833],
  // Northern
  Tamale: [9.4008, -0.8393],
  Yendi: [9.4433, -0.0083],
  Savelugu: [9.6167, -0.8167],
  Bimbilla: [8.6833, -0.05],
  Gushegu: [9.9167, -0.1],
  // Western
  Takoradi: [4.9, -1.75],
  Sekondi: [4.9333, -1.7167],
  Tarkwa: [5.3, -1.9833],
  Axim: [4.8667, -2.2333],
  "Agona Nkwanta": [5.1, -1.9333],
  // Western North
  "Sefwi Wiawso": [6.2, -2.6833],
  Bibiani: [5.7, -2.3167],
  Juaboso: [6.3833, -2.85],
  // Eastern
  Koforidua: [6.09, -0.26],
  Nsawam: [5.8, -0.35],
  Mpraeso: [6.5833, -0.7333],
  "Akim Oda": [5.9264, -0.9864],
  Somanya: [6.1167, -0.05],
  // Central
  "Cape Coast": [5.105, -1.2467],
  Winneba: [5.3486, -0.63],
  Swedru: [5.5333, -0.7],
  Elmina: [5.0833, -1.35],
  "Assin Fosu": [5.7, -1.2833],
  // Volta
  Ho: [6.6111, 0.4714],
  Hohoe: [7.15, 0.47],
  Keta: [5.9167, 0.9833],
  Aflao: [6.1167, 1.1833],
  Sogakope: [6.0, 0.6],
  // Upper East
  Bolgatanga: [10.7833, -0.85],
  Bawku: [11.05, -0.25],
  Navrongo: [10.5267, -1.1133],
  Zebilla: [10.9167, -0.4833],
  // Upper West
  Wa: [10.0667, -2.5],
  Lawra: [10.3167, -2.8333],
  Tumu: [10.8667, -0.4833],
  Nandom: [10.9833, -2.7333],
  // Bono
  Sunyani: [7.3333, -2.3333],
  Berekum: [7.45, -2.5833],
  "Dormaa Ahenkro": [7.2833, -3.0167],
  Wamfie: [7.4333, -2.6333],
  // Bono East
  Techiman: [7.5833, -1.9333],
  Kintampo: [8.05, -1.3],
  Atebubu: [7.75, -0.9833],
  // Ahafo
  Goaso: [6.9833, -2.5167],
  Bechem: [6.8667, -2.05],
  Hwidiem: [6.7333, -1.4167],
  // Savannah
  Damongo: [9.0833, -1.6667],
  Bole: [9.0333, -2.4833],
  Salaga: [8.45, -0.5167],
  // North East
  Nalerigu: [10.5167, -0.3667],
  Gambaga: [10.5333, -0.1833],
  Walewale: [10.15, -0.9],
};

/** Great-circle distance in kilometres, or null if either town is unknown. */
export function distanceKm(a: string, b: string): number | null {
  if (!a || !b || a === b) return a === b && a ? 0 : null;
  const from = CITY_COORDS[a];
  const to = CITY_COORDS[b];
  if (!from || !to) return null;
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(to[0] - from[0]);
  const dLng = toRad(to[1] - from[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from[0])) * Math.cos(toRad(to[0])) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10;
}

/** "12.4 km" / "—" for display. */
export function formatDistance(km: number | null): string {
  if (km === null) return "—";
  if (km < 1) return "<1 km";
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

/**
 * Approximate land adjacency between Ghana's 16 regions. Used to widen the
 * donor search when a request is ageing without enough pledges.
 */
export const NEIGHBOURS: Record<string, string[]> = {
  "Greater Accra": ["Central", "Eastern", "Volta"],
  Ashanti: ["Bono", "Bono East", "Ahafo", "Eastern", "Central", "Western North"],
  Northern: ["Savannah", "North East", "Upper East", "Bono East"],
  Western: ["Western North", "Central"],
  "Western North": ["Western", "Ashanti", "Bono"],
  Eastern: ["Greater Accra", "Ashanti", "Central", "Volta", "Western North"],
  Central: ["Western", "Ashanti", "Eastern", "Greater Accra"],
  Volta: ["Greater Accra", "Eastern"],
  "Upper East": ["North East", "Upper West", "Northern"],
  "Upper West": ["Upper East", "North East", "Savannah"],
  Bono: ["Bono East", "Ahafo", "Western North", "Ashanti"],
  "Bono East": ["Northern", "Savannah", "Bono", "Ashanti", "Ahafo"],
  Ahafo: ["Bono", "Bono East", "Ashanti"],
  Savannah: ["Northern", "Bono East", "Upper West"],
  "North East": ["Northern", "Upper East", "Upper West", "Savannah"],
};

/**
 * Escalation ladder: how many hours a request stays at each level before the
 * search widens (0 = same region → 1 = + neighbours → 2 = nationwide).
 */
export const ESCALATION_HOURS: Record<string, number> = {
  critical: 2,
  urgent: 12,
  normal: 48,
};

export type EscalationLevel = 0 | 1 | 2;

/** Derive the level a request *should* be at, given its age. */
export function escalationLevelFor(urgency: string, ageHours: number): EscalationLevel {
  const step = ESCALATION_HOURS[urgency] ?? 48;
  if (ageHours >= step * 2) return 2;
  if (ageHours >= step) return 1;
  return 0;
}

/** Regions reachable at a given escalation level. */
export function scopeRegions(level: EscalationLevel, region: string): string[] {
  if (level <= 0) return [region];
  if (level === 1) return [region, ...(NEIGHBOURS[region] ?? [])];
  return [...GHANA_REGIONS];
}

export const ESCALATION_LABELS: Record<EscalationLevel, string> = {
  0: "Same region",
  1: "Neighbouring regions",
  2: "Nationwide",
};

export const URGENCIES = [
  { value: "critical", label: "Critical", hint: "Life-threatening" },
  { value: "urgent", label: "Urgent", hint: "Within 24 hours" },
  { value: "normal", label: "Normal", hint: "Scheduled procedure" },
] as const;

export function urgencyClass(urgency: string): string {
  switch (urgency) {
    case "critical":
      return "bg-rose-600 text-white";
    case "urgent":
      return "bg-amber-100 text-amber-800 ring-amber-200";
    default:
      return "bg-zinc-100 text-zinc-700 ring-zinc-200";
  }
}

export const DONATION_INTERVAL_DAYS = 84; // 12 weeks

export function daysSinceLastDonation(last: string | null): number | null {
  if (!last) return null;
  const diff = Date.now() - new Date(last + "T00:00:00").getTime();
  return Math.floor(diff / 86400000);
}

export function isEligibleToDonate(last: string | null): boolean {
  const d = daysSinceLastDonation(last);
  if (d === null) return true;
  return d >= DONATION_INTERVAL_DAYS;
}
