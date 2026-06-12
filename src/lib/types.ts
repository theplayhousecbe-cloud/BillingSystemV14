export type TableId = string;
export const DEFAULT_TABLE_IDS: TableId[] = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];
export const TABLE_CAPACITY = 100;

export interface Staff {
  id?: string;
  name: string;
  mobile: string;
  loggedInAt: number;
  role: string;
  access?: string;
}

export type AdultRate = 149 | 99 | number;
export type PackageId = "games-food-199" | "games-food-149" | "kids-food-99" | "kids-above-10-149" | "games-only-99" | "cafe-only" | "custom";

export interface PricingPlan {
  packageId?: PackageId;
  packageName?: string;
  adultRate: number;
  kidRate: number; // legacy/default (below 10)
  kidRateAbove10: number;
  subsequentRate: number;
  custom: boolean;
  selectAllMenu: boolean;
  menuItems?: string[];
  memberRates?: number[];
  memberKinds?: Person["kind"][];
}

export const PACKAGES: { id: PackageId; name: string; adultRate: number; kidRate: number; subsequentRate: number; description: string }[] = [
  { id: "games-food-199", name: "1). 199 Package (Games + Food)", adultRate: 199, kidRate: 199, subsequentRate: 99, description: "1hr games + food included" },
  { id: "games-food-149", name: "2). 149 Package (Games + Food)", adultRate: 149, kidRate: 149, subsequentRate: 99, description: "1hr games + food included" },
  { id: "kids-food-99", name: "3). 99 Kids <10 Package (Games + Food)", adultRate: 99, kidRate: 99, subsequentRate: 99, description: "1hr games + food for kids" },
  { id: "kids-above-10-149", name: "4). 149 Kids >10 Package (Games + Food)", adultRate: 149, kidRate: 149, subsequentRate: 99, description: "1hr games + food for kids above 10" },
  { id: "games-only-99", name: "5). 99 Games Only (No Food)", adultRate: 99, kidRate: 99, subsequentRate: 99, description: "1hr games only, no food" },
  { id: "cafe-only", name: "6). Cafe Only (No Time Charge)", adultRate: 0, kidRate: 0, subsequentRate: 0, description: "Only menu bill, no time charge" },
];

// NEW — individual person tracked across the whole session.
// `label` is auto-assigned ("A", "B", "C"...) and is stable for the life of the session.
// `joinedAt` is when this specific person joined the session.
// `leftAt` (optional) is when they left; if absent they are still present.
// `firstHourRate` is what THIS person pays for their first 60 minutes.
// After the first 60 minutes everyone is billed at the session's `subsequentRate`.
export interface Person {
  id: string;
  label: string;        // "A", "B", "C" …
  kind: "adult" | "kid" | "kid_above_10" | "games_only" | "cafe_only";
  joinedAt: number;
  leftAt?: number;
  firstHourRate: number;
  pausedMs?: number;
}

export interface Session {
  id: string;
  customerName: string;
  customerMobile: string;
  tableIds: TableId[];
  adults: number;        // legacy snapshot at start
  kids: number;          // legacy snapshot at start (below 10)
  kidsAbove10: number;   // NEW snapshot at start
  pricing: PricingPlan;
  startedAt: number;     // ms epoch — EDITABLE
  plannedDurationMin: number;
  endedAt?: number;
  status: "active" | "completed" | "cancelled";
  staffName: string;
  hosts?: string[];
  history: Array<{ at: number; adults: number; kids: number }>; // legacy
  persons?: Person[];    // NEW source of truth
  menuOrders?: Record<string, number>;
  sentOrders?: Record<string, number>;
  pausedMs?: number;
  gamesPlayed?: string[];
  hostHistory?: { hosts: string[]; at: number }[];
}

import { menuApi, type MenuItem } from "./menu";

export type { MenuItem };

// We export a getter for dynamic usages, but for immediate backwards-compatibility, 
// we can export the current state. However, it's safer to export a getter function 
// or let components fetch it themselves. For compatibility with places that don't 
// expect a function, we will use a getter proxy.
export const MENU_ITEMS = new Proxy([], {
  get: (target, prop) => {
    const items = menuApi.get();
    const value = (items as any)[prop];
    return typeof value === 'function' ? value.bind(items) : value;
  }
}) as unknown as MenuItem[];

export interface BillLine {
  label: string;
  qty: number;
  rate: number;
  amount: number;
  qtyLabel?: string;
  rateLabel?: string;
  subLabel?: string;
}
export interface Bill {
  sessionId: string;
  customerName: string;
  customerMobile: string;
  tables: TableId[];
  startedAt: number;
  endedAt: number;
  durationMin: number;
  lines: BillLine[];
  subtotal: number;
  total: number;
}
