import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, Users } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { RequireAuth } from "@/components/AuthGuard";
import { TableGrid } from "@/components/TableGrid";
import { HostStatus } from "@/components/HostStatus";
import { useTick } from "@/hooks/use-tick";
import { useEffect, useState } from "react";
import { sessionsApi } from "@/lib/sessions";
import type { Session } from "@/lib/types";
import { storage } from "@/lib/storage";
import { formatDuration } from "@/lib/billing";

export const Route = createFileRoute("/")({
  component: () => (<RequireAuth><Dashboard /></RequireAuth>),
});

function Dashboard() {
  const tick = useTick(1000);
  const [active, setActive] = useState<Session[]>([]);
  const [tables, setTables] = useState<string[]>(storage.getTables());
  
  useEffect(() => {
    const refresh = () => setActive(sessionsApi.active());
    const refreshTables = () => setTables(storage.getTables());
    refresh();
    window.addEventListener("ph_sessions_changed", refresh);
    window.addEventListener("ph_tables_changed", refreshTables);
    return () => {
      window.removeEventListener("ph_sessions_changed", refresh);
      window.removeEventListener("ph_tables_changed", refreshTables);
    };
  }, []);

  const totalGuests = active.reduce((a, s) => {
    return a + (s.persons ? s.persons.filter(p => !p.leftAt).length : s.adults + s.kids + (s.kidsAbove10 || 0));
  }, 0);
  const tablesBusy = new Set(active.flatMap((s) => s.tableIds)).size;

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold sm:text-3xl">Live Tables</h1>
            <p className="text-sm text-muted-foreground">{tables.length} tables · Capacity 4 / table</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/history" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              History
            </Link>
            <Link to="/menu" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              Menu
            </Link>
            <Link to="/new" className="inline-flex items-center gap-2 rounded-full bg-blue-500 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-blue-600 hover:shadow-md">
              <Plus className="h-4 w-4" /> New Session
            </Link>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Tables Busy" value={`${tablesBusy} / ${tables.length}`} />
          <Stat label="Tables Free" value={`${tables.length - tablesBusy}`} accent="success" />
          <Stat label="Active Sessions" value={String(active.length)} />
          <Stat label="Guests Inside" value={String(totalGuests)} icon={<Users className="h-4 w-4" />} />
        </div>

        <TableGrid tick={tick} />

        <HostStatus />

        {active.length > 0 && (
          <div className="mt-10">
            <h2 className="mb-3 font-display text-lg font-semibold">Active Sessions</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {active.map((s) => (
                <Link key={s.id} to="/session/$id" params={{ id: s.id }} className="glass rounded-2xl p-4 transition hover:scale-[1.01]">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium">{s.customerName}</div>
                      <div className="text-xs text-muted-foreground">{s.customerMobile}</div>
                    </div>
                    <div className="flex flex-wrap justify-end gap-1">
                      {s.tableIds.map((t) => (
                        <span key={t} className="rounded-md bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">{t}</span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{s.persons ? s.persons.filter(p => !p.leftAt).length : s.adults + s.kids + (s.kidsAbove10 || 0)} guests</span>
                    <span className="tabular-nums">{formatDuration(Date.now() - s.startedAt)} elapsed</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function Stat({ label, value, accent, icon }: { label: string; value: string; accent?: "success"; icon?: React.ReactNode }) {
  return (
    <div className="rounded-[24px] bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-center justify-between">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</div>
        {icon && <div className="text-slate-400">{icon}</div>}
      </div>
      <div className={`mt-2 font-display text-[28px] font-black ${accent === "success" ? "text-emerald-500" : "text-slate-800"}`}>{value}</div>
    </div>
  );
}
