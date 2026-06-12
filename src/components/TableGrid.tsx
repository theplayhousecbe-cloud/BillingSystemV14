import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Clock, Users, Plus } from "lucide-react";
import type { Session, TableId } from "@/lib/types";
import { storage } from "@/lib/storage";
import { sessionsApi } from "@/lib/sessions";
import { formatDuration } from "@/lib/billing";

interface Props { tick: number }

export function TableGrid({ tick }: Props) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [tables, setTables] = useState<string[]>(storage.getTables());
  useEffect(() => {
    const refresh = () => setSessions(sessionsApi.active());
    const refreshTables = () => setTables(storage.getTables());
    refresh();
    window.addEventListener("ph_sessions_changed", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("ph_tables_changed", refreshTables);
    return () => {
      window.removeEventListener("ph_sessions_changed", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("ph_tables_changed", refreshTables);
    };
  }, []);

  const tableMap = new Map<TableId, Session>();
  sessions.forEach((s) => s.tableIds.forEach((t) => tableMap.set(t, s)));

  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-9">
      {tables.map((id) => {
        const s = tableMap.get(id);
        const occupied = !!s;
        const elapsed = s ? Date.now() - s.startedAt : 0;
        const planned = s ? s.plannedDurationMin * 60_000 : 0;
        const remaining = s ? Math.max(0, planned - elapsed) : 0;
        const card = (
          <div className={`relative overflow-hidden rounded-[24px] p-5 shadow-sm transition hover:-translate-y-0.5 ${occupied ? "bg-white" : "bg-white/80"} border border-transparent hover:shadow-md`}>
            <div className="absolute right-4 top-4 flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${occupied ? "bg-red-500" : "bg-emerald-500"} animate-pulse`} />
              <span className={`text-[9px] font-bold uppercase tracking-wider ${occupied ? "text-red-500" : "text-emerald-500"}`}>
                {occupied ? "Busy \u2192" : "Free"}
              </span>
            </div>
            <div className="font-display text-[28px] font-black leading-none text-slate-800">{id}</div>
            <div className="mt-4 space-y-1.5">
              {occupied ? (
                <>
                  <div className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-600">{s!.customerName}</div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                    <Users className="h-3 w-3" /> {s!.persons ? s!.persons.filter(p => !p.leftAt).length : s!.adults + s!.kids + (s!.kidsAbove10 || 0)} ppl
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] tabular-nums text-slate-800 font-bold">
                    <Clock className="h-3 w-3" /> {formatDuration(elapsed)}
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400">
                  Tap to assign <span className="text-[14px] leading-none mb-0.5">⇡</span>
                </div>
              )}
            </div>
          </div>
        );
        return s ? (
          <Link key={id} to="/session/$id" params={{ id: s.id }} className="group relative block" data-tick={tick}>{card}</Link>
        ) : (
          <Link key={id} to="/new" search={{ table: id }} className="group relative block" data-tick={tick}>{card}</Link>
        );
      })}
      <button type="button" onClick={() => {
        const newId = prompt("Enter new table ID:");
        if (newId && !tables.includes(newId.trim().toUpperCase())) {
          storage.setTables([...tables, newId.trim().toUpperCase()]);
        }
      }} className="flex min-h-[140px] flex-col items-center justify-center rounded-[24px] bg-white/60 p-4 transition hover:-translate-y-0.5 hover:bg-white hover:shadow-md text-slate-400 hover:text-indigo-500">
        <Plus className="mb-2 h-5 w-5" />
        <span className="text-[11px] font-bold">Add Table</span>
      </button>
    </div>
  );
}
