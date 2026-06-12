import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useRef } from "react";
import { ArrowLeft, Check, Minus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { AppHeader } from "@/components/AppHeader";
import { RequireAuth, useStaff } from "@/components/AuthGuard";
import { TABLE_CAPACITY, MENU_ITEMS, PACKAGES, type PricingPlan, type TableId, type PackageId } from "@/lib/types";
import { storage } from "@/lib/storage";
import { sessionsApi } from "@/lib/sessions";
import { formatDuration } from "@/lib/billing";

const searchSchema = z.object({ table: z.string().optional() });

export const Route = createFileRoute("/new")({
  validateSearch: (s) => searchSchema.parse(s),
  component: () => (<RequireAuth><NewSession /></RequireAuth>),
});

import { EMPLOYEES } from "@/lib/employees";

// Default roster of cafe hosts (staff on floor).
const DEFAULT_HOSTS = EMPLOYEES.filter(e => e.role.toLowerCase() === "host").map(e => e.username);

function NewSession() {
  const nav = useNavigate();
  const search = Route.useSearch();
  const { staff } = useStaff();

  const [allTables, setAllTables] = useState(() => storage.getTables());
  useEffect(() => {
    const h = () => setAllTables(storage.getTables());
    window.addEventListener("ph_tables_changed", h);
    return () => window.removeEventListener("ph_tables_changed", h);
  }, []);

  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const [isManualStart, setIsManualStart] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setElapsed(Date.now() - startedAt), 1000);
    return () => clearInterval(i);
  }, [startedAt]);

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [adults, setAdults] = useState(2);
  const [kids, setKids] = useState(0);
  const [kidsAbove10, setKidsAbove10] = useState(0);
  // Per-member selection (PackageId or custom number). Length always = adults + kids + kidsAbove10.
  const [memberSelections, setMemberSelections] = useState<Array<PackageId | number>>(() => Array(2).fill("games-food-199"));
  // Preset that gets applied to all members via the "Apply to all" button
  const [bulkPreset, setBulkPreset] = useState<PackageId | "custom">("games-food-199");
  const [bulkCustom, setBulkCustom] = useState<number>(149);
  const [selectAllMenu, setSelectAllMenu] = useState(false);
  const [menuQty, setMenuQty] = useState<Record<string, number>>({});
  const [menuFilter, setMenuFilter] = useState("All");

  const getRate = (sel: PackageId | number) => {
    if (typeof sel === "number") return sel;
    return PACKAGES.find((p) => p.id === sel)?.adultRate ?? 149;
  };

  const [customHosts, setCustomHosts] = useState<string[]>(storage.getHosts());
  const [hiddenHosts, setHiddenHosts] = useState<string[]>(() => {
    return JSON.parse(localStorage.getItem("ph_hidden_hosts") || "[]");
  });

  useEffect(() => {
    const handleHostsChanged = () => setCustomHosts(storage.getHosts());
    const handleHiddenChanged = () => setHiddenHosts(JSON.parse(localStorage.getItem("ph_hidden_hosts") || "[]"));
    window.addEventListener("ph_hosts_changed", handleHostsChanged);
    window.addEventListener("ph_hidden_hosts_changed", handleHiddenChanged);
    return () => {
      window.removeEventListener("ph_hosts_changed", handleHostsChanged);
      window.removeEventListener("ph_hidden_hosts_changed", handleHiddenChanged);
    };
  }, []);

  const hostRoster = useMemo(() => {
    const active = Array.from(new Set([...DEFAULT_HOSTS, ...customHosts])).filter((h) => !hiddenHosts.includes(h));
    const me = staff?.name?.trim();
    if (me && !active.includes(me)) {
      return [me, ...active];
    }
    return active;
  }, [customHosts, hiddenHosts, staff]);

  const [hosts, setHosts] = useState<string[]>(() => (staff?.name ? [staff.name] : []));
  const [newHost, setNewHost] = useState("");

  const menuItems = useMemo(() => {
    return JSON.parse(localStorage.getItem("ph_menu_items") || "null") || [
      { id: "veg_momos", label: "Veg Momos (6 pcs)", price: 119, category: "Momos" },
      { id: "schezwan_momos", label: "Pan Tossed Schezwan Momos (6 pcs)", price: 149, category: "Momos" },
      { id: "french_fries", label: "French Fries (150g)", price: 99, category: "Fries" },
      { id: "masala_fries", label: "Masala Fries (150g)", price: 119, category: "Fries" },
      { id: "crinkle_fries", label: "Crinkle Cut Fries (150g)", price: 129, category: "Fries" },
      { id: "peri_peri_fries", label: "Peri Peri Fries (150g)", price: 139, category: "Fries" },
      { id: "loaded_fries", label: "Loaded Fries (150g)", price: 169, category: "Fries" },
      { id: "mexican_loaded_fries", label: "Mexican Loaded Fries (150g)", price: 189, category: "Fries" },
      { id: "honey_chilli_fries", label: "Honey Chilli Fries (150g)", price: 199, category: "Fries" },
      { id: "potato_wedges", label: "Potato Wedges (12 pcs)", price: 99, category: "Sides" },
      { id: "peri_peri_wedges", label: "Peri Peri Wedges (12 pcs)", price: 129, category: "Sides" },
      { id: "onion_rings", label: "Onion Rings (6 pcs)", price: 129, category: "Sides" },
      { id: "punjabi_samosa", label: "Punjabi Samosa (2 pcs)", price: 79, category: "Sides" },
      { id: "potato_cheese_shots", label: "Potato Cheese Nugget Shotz (6 pcs)", price: 149, category: "Cheese Bites" },
      { id: "jalapeno_cheese_pops", label: "Jalapeno Cheese Pops (6 pcs)", price: 169, category: "Cheese Bites" },
      { id: "classic_nachos", label: "Classic Nachos", price: 129, category: "Nachos" },
      { id: "cheesy_nachos_supreme", label: "Cheesy Nachos Supreme", price: 149, category: "Nachos" },
      { id: "loaded_nachos_fiesta", label: "Loaded Nachos Fiesta", price: 189, category: "Nachos" },
      { id: "butter_blast_corn", label: "Butter Blast Corn Cup", price: 89, category: "Quick Bites" },
      { id: "masala_corn_craze", label: "Masala Corn Craze", price: 99, category: "Quick Bites" },
      { id: "cheesy_corn_overload", label: "Cheesy Corn Overload", price: 129, category: "Quick Bites" },
      { id: "classic_popcorn", label: "Classic Movie Night Popcorn", price: 79, category: "Popcorn" },
      { id: "cheese_burst_popcorn", label: "Cheese Burst Popcorn", price: 99, category: "Popcorn" },
      { id: "peri_peri_popcorn", label: "Peri Peri Popcorn", price: 99, category: "Popcorn" },
      { id: "black_current_mojito", label: "Black Current Mojito", price: 119, category: "Mojitos" },
      { id: "blue_lagoon_mojito", label: "Blue Lagoon Mojito", price: 129, category: "Mojitos" },
      { id: "green_apple_mojito", label: "Green Apple Mojito", price: 129, category: "Mojitos" },
      { id: "solo_gamer_combo", label: "Solo Gamer Combo", price: 199, category: "Combos" },
      { id: "momo_combo", label: "Momo Combo", price: 249, category: "Combos" },
      { id: "schezwan_combo", label: "Schezwan Combo", price: 279, category: "Combos" },
      { id: "loaded_fries_combo", label: "Loaded Fries Combo", price: 299, category: "Combos" },
      { id: "cheese_lover_combo", label: "Cheese Lover Combo", price: 299, category: "Combos" },
      { id: "sharing_combo", label: "Sharing Combo", price: 449, category: "Combos" }
    ];
  }, []);

  const occupied = useMemo(() => {
    const set = new Set<TableId>();
    sessionsApi.active().forEach((s) => s.tableIds.forEach((t) => set.add(t)));
    return set;
  }, []);

  // Hosts already attending an active session — useful for UI status but no longer a restriction.
  const hostCustomerMap = useMemo(() => {
    const map = new Map<string, number>();
    sessionsApi.active().forEach((s) => {
      const activePpl = s.persons ? s.persons.filter((p) => !p.leftAt).length : s.adults + s.kids + s.kidsAbove10;
      const hostNames = (s.hosts && s.hosts.length > 0 ? s.hosts : [s.staffName]).filter(Boolean);
      if (hostNames.length > 0) {
        const baseShare = Math.floor(activePpl / hostNames.length);
        let remainder = activePpl % hostNames.length;
        hostNames.forEach((n) => {
          const name = n.trim();
          const share = baseShare + (remainder > 0 ? 1 : 0);
          remainder--;
          map.set(name, (map.get(name) || 0) + share);
        });
      }
    });
    return map;
  }, []);

  const totalAttendingCustomers = useMemo(() => {
    return Array.from(hostCustomerMap.values()).reduce((a, b) => a + b, 0);
  }, [hostCustomerMap]);

  const totalPersons = adults + kids + kidsAbove10;

  // AUTO-SELECT TABLES based on totalPersons (minimum tables to fit everyone),
  // picked from the free tables in alphabetical order.
  const autoTables = useMemo<TableId[]>(() => {
    if (totalPersons < 1) return [];
    const need = Math.max(1, Math.ceil(totalPersons / TABLE_CAPACITY));
    const free = allTables.filter((t) => !occupied.has(t));
    // Honour the table that came in via ?table=… as a starting hint.
    const hinted = search.table && free.includes(search.table as TableId)
      ? [search.table as TableId, ...free.filter((t) => t !== search.table)]
      : free;
    return hinted.slice(0, need);
  }, [totalPersons, occupied, search.table, allTables]);

  const [tables, setTables] = useState<TableId[]>(() => {
    const free = allTables.filter((t) => !occupied.has(t));
    if (search.table && free.includes(search.table as TableId)) return [search.table as TableId];
    return [];
  });
  const [autoMode, setAutoMode] = useState(false);

  // Synchronize 'tables' state with 'autoTables' when in autoMode
  useEffect(() => {
    if (autoMode) setTables(autoTables);
  }, [autoMode, autoTables]);

  // When totalPersons changes, optionally drop into autoMode if not customized
  useEffect(() => {
    if (totalPersons > 0 && tables.length === 0) setAutoMode(true);
  }, [totalPersons, tables.length]);
  // Keep memberSelections length in sync with adults + kids
  const countsRef = useRef({ adults, kids, kidsAbove10 });
  useEffect(() => {
    const prevC = { ...countsRef.current };
    if (prevC.adults === adults && prevC.kids === kids && prevC.kidsAbove10 === kidsAbove10) return;
    
    setMemberSelections((prev) => {
      let adultSeg = prev.slice(0, prevC.adults);
      let kidSeg = prev.slice(prevC.adults, prevC.adults + prevC.kids);
      let above10Seg = prev.slice(prevC.adults + prevC.kids);

      if (adults > prevC.adults) adultSeg.push(...Array(adults - prevC.adults).fill("games-food-199"));
      else adultSeg = adultSeg.slice(0, adults);

      if (kids > prevC.kids) kidSeg.push(...Array(kids - prevC.kids).fill("kids-food-99"));
      else kidSeg = kidSeg.slice(0, kids);

      if (kidsAbove10 > prevC.kidsAbove10) above10Seg.push(...Array(kidsAbove10 - prevC.kidsAbove10).fill("kids-above-10-149"));
      else above10Seg = above10Seg.slice(0, kidsAbove10);

      return [...adultSeg, ...kidSeg, ...above10Seg];
    });
    
    countsRef.current = { adults, kids, kidsAbove10 };
  }, [adults, kids, kidsAbove10]);

  const memberRates = memberSelections.map(getRate);

  const capacity = tables.length * TABLE_CAPACITY;
  const ratesTotal = memberRates.reduce((a, b) => a + b, 0);

  const toggleTable = (t: TableId) => {
    if (occupied.has(t)) return;
    setAutoMode(false);
    setTables((prev) => {
      if (prev.includes(t)) return prev.filter((x) => x !== t);
      return [...prev, t];
    });
  };

  const toggleHost = (h: string) => {
    setHosts((prev) => prev.includes(h) ? prev.filter((x) => x !== h) : [...prev, h]);
  };
  const addHost = () => {
    const v = newHost.trim();
    if (!v) return;
    const current = storage.getHosts();
    if (!current.includes(v)) {
      storage.setHosts([...current, v]);
    }
    if (!hosts.includes(v)) setHosts((h) => [...h, v]);
    setNewHost("");
  };

  const setQty = (id: string, qty: number) => {
    setMenuQty((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });
  };
  const totalMenuQty = Object.values(menuQty).reduce((a, b) => a + b, 0);
  const totalMenuAmt = Object.entries(menuQty).reduce((sum: number, [id, qty]: any) => {
    const item = menuItems.find((m: any) => m.id === id);
    return sum + (qty * (item?.price || 0));
  }, 0);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Customer name required");
    if (mobile.trim() && !/^\d{10}$/.test(mobile)) return toast.error("Valid 10-digit mobile required");
    if (totalPersons < 1) return toast.error("At least 1 person required");
    if (tables.length === 0) return toast.error("No free tables available");
    if (hosts.length === 0) return toast.error("Pick at least one host");
    if (memberRates.some((r) => r === undefined || r === null || r < 0 || isNaN(r))) return toast.error("Every member needs a valid rate");

    const isCafeOnly = memberRates.every((r) => r === 0);
    
    // Explicitly determine member kinds based on UI selections
    const memberKinds: import("@/lib/types").Person["kind"][] = memberSelections.map((sel, i) => {
      if (sel === "games-only-99") return "games_only";
      if (sel === "cafe-only") return "cafe_only";
      if (sel === "kids-food-99") return "kid";
      if (sel === "kids-above-10-149") return "kid_above_10";
      // Handle custom pricing or games-food-149 based on their index (row)
      if (i >= adults + kids) return "kid_above_10";
      if (i >= adults) return "kid";
      return "adult";
    });

    const adultRates = memberRates.filter((_, i) => memberKinds[i] === "adult");
    const adultRatesAvg = adultRates.length ? Math.round(adultRates.reduce((a, b) => a + b, 0) / adultRates.length) : 149;

    const pricing: PricingPlan = {
      adultRate: adultRatesAvg,
      kidRate: isCafeOnly ? 0 : 99,
      kidRateAbove10: isCafeOnly ? 0 : 149,
      subsequentRate: isCafeOnly ? 0 : 99,
      custom: memberSelections.some((s) => typeof s === "number"),
      selectAllMenu,
      menuItems: selectAllMenu ? menuItems.map((m: any) => m.id) : Object.keys(menuQty),
      memberRates: [...memberRates],
      memberKinds: [...memberKinds],
    };

    const s = sessionsApi.create({
      customerName: name.trim().toUpperCase(),
      customerMobile: mobile,
      tableIds: tables,
      adults,
      kids,
      kidsAbove10,
      pricing,
      plannedDurationMin: 60,
      staffName: hosts[0] ?? staff?.name ?? "Unknown",
      hosts,
      startedAt,
    });
    // Seed pre-ordered menu items so they appear on the live bill immediately
    if (!selectAllMenu) {
      for (const [itemId, qty] of Object.entries(menuQty)) {
        sessionsApi.updateMenuQty(s.id, itemId, qty);
      }
    }

    // 🚨 Always send order to Kitchen App's 'orders' table via Supabase
    const itemsArr = selectAllMenu
      ? [{ name: "Full menu offered", qty: 1 }]
      : Object.entries(menuQty)
          .filter(([, qty]) => qty > 0)
          .map(([itemId, qty]) => {
            const m = menuItems.find((x: any) => x.id === itemId);
            return { name: m?.label || itemId, qty };
          });

    import("@/lib/supabase").then(({ supabase }) => {
      supabase.from("orders").insert({
        session_id: s.id,
        table_number: tables.join(", "),
        customer_count: totalPersons,
        items: itemsArr,
      }).then(({ error }) => {
        if (error) console.error("Failed to send to kitchen:", error.message, error);
        else console.log("✅ Order sent to kitchen for table", tables.join(", "));
      });
    });

    toast.success("Session started — sent to kitchen counter");
    nav({ to: "/session/$id", params: { id: s.id } });
  };

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <button onClick={() => nav({ to: "/" })} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="glass-strong sticky top-20 z-10 mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Session timer</div>
            <div className="font-display text-2xl font-bold tabular-nums">{formatDuration(elapsed)}</div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Started</div>
              {isManualStart ? (
                <input
                  type="datetime-local"
                  step="1"
                  value={new Date(startedAt - (new Date().getTimezoneOffset() * 60000)).toISOString().slice(0, 19)}
                  onChange={(e) => {
                    const parsed = new Date(e.target.value).getTime();
                    if (!isNaN(parsed)) setStartedAt(parsed);
                  }}
                  className="bg-transparent text-sm font-medium outline-none"
                />
              ) : (
                <div className="text-sm font-medium">{new Date(startedAt).toLocaleTimeString()}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsManualStart(!isManualStart)}
              className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase transition ${isManualStart ? "bg-primary text-primary-foreground" : "glass text-muted-foreground"}`}
            >
              {isManualStart ? "Manual" : "Auto"}
            </button>
          </div>
        </div>

        <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2">
          <section className="glass space-y-4 rounded-2xl p-5">
            <h2 className="font-display text-lg font-semibold">Customer Details</h2>
            <Field label="Name" id="customer-name">
              <input
                id="customer-name"
                name="customer-name"
                value={name}
                onChange={(e) => setName(e.target.value.toUpperCase())}
                placeholder="CUSTOMER NAME"
                className="w-full bg-transparent uppercase outline-none placeholder:opacity-40"
                style={{ textTransform: "uppercase" }}
              />
            </Field>
            <Field label="Mobile" id="customer-mobile">
              <input
                id="customer-mobile"
                name="customer-mobile"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                inputMode="numeric"
                placeholder="10-digit mobile"
                className="w-full bg-transparent outline-none"
              />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Counter label="Adults" value={adults} onChange={(n) => { setAdults(n); setAutoMode(true); }} min={0} />
              <Counter label="Kids <10" value={kids} onChange={(n) => { setKids(n); setAutoMode(true); }} min={0} />
              <Counter label="Kids >10" value={kidsAbove10} onChange={(n) => { setKidsAbove10(n); setAutoMode(true); }} min={0} />
            </div>
            <div className="flex items-center justify-between">
              <div className="text-xs text-muted-foreground">
                Total: <span className="font-semibold text-foreground">{totalPersons} persons</span>
              </div>
              <button
                type="button"
                onClick={() => { setAdults(2); setKids(0); setKidsAbove10(0); setAutoMode(true); }}
                className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground transition hover:border-destructive hover:text-destructive"
              >
                Reset
              </button>
            </div>
          </section>

          <section className="glass space-y-4 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Tables</h2>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{tables.length} selected</span>
              </div>
            </div>
            <div className="text-[11px] text-muted-foreground">
              Select tables for this session. Tap a table to select/deselect.
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-9 lg:grid-cols-3 xl:grid-cols-9">
              {allTables.map((t) => {
                const isOcc = occupied.has(t);
                const isSel = tables.includes(t);
                return (
                  <button
                    type="button"
                    key={t}
                    disabled={isOcc}
                    onClick={() => toggleTable(t)}
                    className={`relative aspect-square rounded-xl text-lg font-bold transition ${
                      isOcc ? "cursor-not-allowed bg-destructive/15 text-destructive/60 line-through" :
                      isSel ? "scale-[1.04] text-primary-foreground shadow-lg" : "glass hover:scale-105"
                    }`}
                    style={isSel ? { background: "var(--gradient-primary)" } : undefined}
                  >
                    {t}
                    {!isOcc && !isSel && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-success" />}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="glass space-y-4 rounded-2xl p-5 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Hosts</h2>
              <span className="text-xs text-muted-foreground">{Math.round(totalAttendingCustomers)} attending</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {hostRoster.map((h) => {
                const on = hosts.includes(h);
                return (
                  <button
                    type="button"
                    key={h}
                    onClick={() => toggleHost(h)}
                    className={`rounded-full px-4 py-2 text-sm font-bold transition-all ${
                      on ? "text-white shadow-lg scale-105" : "bg-white text-slate-900 border-2 border-slate-200 hover:border-primary"
                    }`}
                    style={on ? { background: "var(--gradient-primary)" } : undefined}
                  >
                    {h}
                    {hostCustomerMap.has(h) && (
                      <span className="ml-1 text-[10px] opacity-70 uppercase">
                        ({Number(hostCustomerMap.get(h))} attending)
                      </span>
                    )}
                    {on && <X className="ml-1 inline h-3 w-3" />}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <input
                id="new-host-name"
                name="new-host-name"
                value={newHost}
                onChange={(e) => setNewHost(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addHost(); } }}
                placeholder="Add host name"
                className="bg-white border-2 border-slate-200 flex-1 rounded-xl px-4 py-2 text-sm font-bold outline-none focus:border-primary text-black"
              />
              <button type="button" onClick={addHost} className="bg-slate-900 text-white inline-flex items-center gap-1 rounded-xl px-4 py-2 text-sm font-bold hover:scale-[1.03] transition-all">
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>
          </section>

          <section className="glass space-y-4 rounded-2xl p-5 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="font-display text-lg font-semibold">Pricing Plan</h2>
              <span className="text-xs text-muted-foreground">
                Total first-hour: <span className="font-semibold text-foreground tabular-nums">₹{ratesTotal}</span>
                {totalPersons > 0 && <> · avg <span className="tabular-nums">₹{Math.round(ratesTotal / totalPersons)}</span>/person</>}
              </span>
            </div>

            {/* Apply-to-all preset row */}
            <div className="rounded-2xl border border-border/40 bg-white/40 p-4 shadow-sm backdrop-blur-md">
              <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground/80">
                Apply to all members
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {PACKAGES.map((p) => (
                  <label key={p.id} className={`flex cursor-pointer items-center gap-3 rounded-full border px-4 py-2 text-[13px] font-semibold transition-all duration-200 ${
                    bulkPreset === p.id 
                      ? "border-transparent text-white shadow-lg scale-[1.02]" 
                      : "border-border/80 bg-white text-slate-900 hover:border-primary hover:shadow-md"
                  }`} style={bulkPreset === p.id ? { background: "var(--gradient-primary)" } : undefined}>
                    <input
                      type="radio"
                      name="bulkPreset"
                      checked={bulkPreset === p.id}
                      onChange={() => {
                        setBulkPreset(p.id);
                        setMemberSelections((prev) => prev.map(() => p.id));
                      }}
                      className="hidden"
                    />
                    <div className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                      bulkPreset === p.id ? "border-white bg-white/20" : "border-muted-foreground/30"
                    }`}>
                      {bulkPreset === p.id && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </div>
                    {p.name}
                  </label>
                ))}
                <label className={`flex cursor-pointer items-center gap-3 rounded-full border px-4 py-2 text-[13px] font-semibold transition-all duration-200 ${
                  bulkPreset === "custom" 
                    ? "border-transparent text-white shadow-lg scale-[1.02]" 
                    : "border-border/80 bg-white text-slate-900 hover:border-primary hover:shadow-md"
                }`} style={bulkPreset === "custom" ? { background: "var(--gradient-primary)" } : undefined}>
                  <input
                    type="radio"
                    name="bulkPreset"
                    checked={bulkPreset === "custom"}
                    onChange={() => setBulkPreset("custom")}
                    className="hidden"
                  />
                  <div className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                    bulkPreset === "custom" ? "border-white bg-white/20" : "border-muted-foreground/30"
                  }`}>
                    {bulkPreset === "custom" && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </div>
                  <span className="flex items-center gap-1 leading-none">
                    Custom <span className="text-xs opacity-80 translate-y-[0.5px]">₹</span>
                  </span>
                  <input
                    id="bulk-custom-rate"
                    name="bulk-custom-rate"
                    type="number"
                    min={0}
                    value={bulkCustom}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setBulkPreset("custom");
                      setBulkCustom(val);
                      setMemberSelections((prev) => prev.map(() => val));
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className={`w-16 rounded-md px-1.5 py-0.5 text-xs outline-none transition-colors ${
                      bulkPreset === "custom" ? "bg-white/20 text-white" : "bg-muted/50"
                    }`}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const v = bulkPreset === "custom" ? bulkCustom : bulkPreset;
                    setMemberSelections((prev) => prev.map(() => v));
                    toast.info(`Applied to all ${totalPersons} members`);
                  }}
                  className="ml-auto inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-white shadow-lg transition-all hover:scale-[1.04] active:scale-95"
                  style={{ background: "var(--gradient-primary)" }}
                >
                  <Check className="h-4 w-4" /> Apply All
                </button>
              </div>
            </div>

            {/* Per-member rate rows */}
            <div className="grid gap-3 sm:grid-cols-2">
              {memberSelections.map((selection, i) => {
                const isAdult = i < adults;
                const label = i < adults 
                  ? `Adult ${i + 1}` 
                  : i < adults + kids 
                    ? `Kid <10 (${i - adults + 1})` 
                    : `Kid >10 (${i - adults - kids + 1})`;
                const currentRate = getRate(selection);
                return (
                  <div key={i} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3 shadow-md border border-slate-200">
                    <div className="text-sm">
                      <span className="font-bold text-slate-900">{label}</span>
                    </div>
                    <div className="flex flex-1 flex-wrap items-center justify-end gap-1.5 sm:gap-2">
                      {PACKAGES.filter(pkg => {
                        if (pkg.id === "games-only-99" || pkg.id === "cafe-only") return true;
                        if (i < adults && (pkg.id === "games-food-149" || pkg.id === "games-food-199")) return true;
                        if (i >= adults && i < adults + kids && pkg.id === "kids-food-99") return true;
                        if (i >= adults + kids && pkg.id === "kids-above-10-149") return true;
                        return false;
                      }).map((pkg) => {
                        let label = `₹${pkg.adultRate}`;
                        if (pkg.id === "cafe-only") label = "Cafe";
                        if (pkg.id === "kids-food-99") label = "Kids <10";
                        if (pkg.id === "kids-above-10-149") label = "Kids >10";
                        if (pkg.id === "games-only-99") label = "Games ₹99";
                        if (pkg.id === "games-food-149") label = "149+Food";
                        if (pkg.id === "games-food-199") label = "199+Food";

                        const isActive = selection === pkg.id;

                        return (
                          <button
                            key={pkg.id}
                            type="button"
                            onClick={() => setMemberSelections((prev) => prev.map((s, idx) => (idx === i ? pkg.id : s)))}
                            className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-all duration-200 ${
                              isActive ? "text-white shadow-md scale-105" : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-black"
                            }`}
                            style={isActive ? { background: "var(--gradient-primary)" } : undefined}
                            title={pkg.name}
                          >
                            {label}
                          </button>
                        );
                      })}
                      <span className="mx-0.5 text-[10px] font-medium text-muted-foreground/60">or</span>
                      <div className="flex items-center gap-0.5">
                        <span className="text-[11px] font-bold text-muted-foreground/80 translate-y-[0.5px]">₹</span>
                        <input
                          type="number"
                          min={0}
                          value={currentRate}
                          onChange={(e) =>
                            setMemberSelections((prev) =>
                              prev.map((s, idx) => (idx === i ? Number(e.target.value) : s)),
                            )
                          }
                          className="w-14 rounded-full bg-slate-100 px-2 py-1 text-[11px] font-bold outline-none border border-slate-300 focus:border-primary text-black"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
              {memberSelections.length === 0 && (
                <div className="text-xs text-muted-foreground">Add at least one adult or kid above to set rates.</div>
              )}
            </div>

            <div className="rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
              <strong className="text-foreground">Billing:</strong> Each member is charged their own first-hour rate
              (prorated to the minute). After the first hour, ₹99/person/hr applies, except for Cafe Only which is ₹0/hr.
            </div>
          </section>

          <section className="glass space-y-4 rounded-2xl p-5 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold">Menu</h2>
              <div className="flex items-center gap-3">
                <select 
                  value={menuFilter} 
                  onChange={(e) => setMenuFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-primary/50"
                >
                  <option value="All">All Categories</option>
                  {Array.from(new Set(menuItems.map((m: any) => m.category || "Other"))).map(c => <option key={c as string} value={c as string}>{c as string}</option>)}
                </select>
                <span className="text-xs text-muted-foreground">
                  {selectAllMenu ? "Full menu offered" : `${totalMenuQty} item${totalMenuQty === 1 ? "" : "s"} · ₹${totalMenuAmt.toFixed(2)}`}
                </span>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={selectAllMenu} onChange={(e) => setSelectAllMenu(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />
                  <span className="font-medium">Select All</span>
                </label>
              </div>
            </div>
            <div className="space-y-6">
              {Array.from(new Set(menuItems.map((m: any) => m.category || "Other")))
                .filter(c => menuFilter === "All" || c === menuFilter)
                .map(category => (
                <div key={category as string}>
                  <h3 className="mb-3 font-display text-[13px] font-bold uppercase tracking-wider text-muted-foreground">{category as string}</h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {menuItems.filter((m: any) => (m.category || "Other") === category).map((m: any) => {
                      const qty = menuQty[m.id] ?? 0;
                      const allMode = selectAllMenu;
                      const active = allMode || qty > 0;
                      return (
                        <div
                          key={m.id}
                          className={`flex items-center gap-2 rounded-xl border p-2 transition ${
                            active ? "border-primary/40 bg-primary/5 shadow-md" : "border-slate-200 bg-white shadow-sm"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-bold text-slate-800 leading-snug">{m.label}</div>
                          </div>
                          
                          <div className="shrink-0 flex items-center justify-center min-w-[80px]">
                            {allMode ? (
                              <span className="w-full text-center rounded-md bg-primary/15 px-2 py-1 text-[10px] font-bold uppercase text-primary">All</span>
                            ) : qty === 0 ? (
                              <button
                                type="button"
                                onClick={() => setQty(m.id, 1)}
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1 text-[13px] font-bold text-primary shadow-sm hover:bg-slate-50 transition"
                              >
                                ADD
                              </button>
                            ) : (
                              <div className="flex items-center justify-between w-full rounded-lg border border-primary/30 bg-white shadow-sm overflow-hidden">
                                <button type="button" onClick={() => setQty(m.id, qty - 1)} className="px-2 py-0.5 text-primary hover:bg-slate-50 font-black text-lg leading-none" aria-label="decrease">
                                  −
                                </button>
                                <input 
                                  type="number" 
                                  min={0}
                                  value={qty}
                                  onChange={(e) => setQty(m.id, parseInt(e.target.value) || 0)}
                                  className="w-6 bg-transparent text-center text-xs font-bold text-slate-800 tabular-nums outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                />
                                <button type="button" onClick={() => setQty(m.id, qty + 1)} className="px-2 py-0.5 text-primary hover:bg-slate-50 font-black text-lg leading-none" aria-label="increase">
                                  +
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="text-[13px] font-bold text-slate-700 shrink-0 w-10 text-right">
                            ₹{m.price}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {selectAllMenu
                ? "Customer will be offered the entire menu."
                : `${totalMenuQty} item(s) pre-ordered for this session.`}
            </div>
          </section>

          <div className="lg:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => nav({ to: "/" })} className="glass rounded-full px-5 py-2.5 text-sm font-medium">Cancel</button>
            <button type="submit" className="inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg transition hover:scale-[1.02]" style={{ background: "var(--gradient-primary)" }}>
              <Check className="h-4 w-4" /> OK — Start Session
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</span>
      <div className="glass flex items-center gap-2 rounded-xl px-3 py-2.5">{children}</div>
    </label>
  );
}

function Counter({ label, value, onChange, min = 0, max }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  const atMax = max !== undefined && value >= max;
  return (
    <div>
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</span>
      <div className="glass flex items-center justify-between rounded-xl px-2 py-1.5">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-muted"><Minus className="h-4 w-4" /></button>
        <span className="font-display text-xl font-bold tabular-nums">{value}</span>
        <button
          type="button"
          onClick={() => { if (!atMax) onChange(value + 1); }}
          disabled={atMax}
          className="grid h-8 w-8 place-items-center rounded-lg hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}