import { createFileRoute, Link } from "@tanstack/react-router";
import { AppHeader } from "@/components/AppHeader";
import { RequireAuth } from "@/components/AuthGuard";
import { useEffect, useState } from "react";
import { sessionsApi } from "@/lib/sessions";
import type { Session } from "@/lib/types";
import { computeBill } from "@/lib/billing";
import { ArrowLeft, Clock, ChevronDown } from "lucide-react";

export const Route = createFileRoute("/history")({
  component: () => (<RequireAuth><HistoryPage /></RequireAuth>),
});

function HistoryPage() {
  const [completed, setCompleted] = useState<Session[]>([]);
  const [activeTab, setActiveTab] = useState<"regular" | "split" | "group">("regular");
  const [timeFilter, setTimeFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("latest");
  
  useEffect(() => {
    const refresh = () => {
      const all = sessionsApi.list();
      setCompleted(all.filter((s) => s.status === "completed" || s.status === "cancelled"));
    };
    refresh();
    window.addEventListener("ph_sessions_changed", refresh);
    return () => window.removeEventListener("ph_sessions_changed", refresh);
  }, []);

  const filteredAndSorted = completed
    .filter(s => {
      if (timeFilter === "all") return true;
      const startedAt = new Date(s.startedAt);
      const now = new Date();
      if (timeFilter === "today") {
        return startedAt.toDateString() === now.toDateString();
      }
      if (timeFilter === "week") {
        const weekAgo = new Date();
        weekAgo.setDate(now.getDate() - 7);
        return startedAt >= weekAgo;
      }
      if (timeFilter === "month") {
        return startedAt.getMonth() === now.getMonth() && startedAt.getFullYear() === now.getFullYear();
      }
      return true;
    })
    .sort((a, b) => {
      const aTime = a.endedAt || 0;
      const bTime = b.endedAt || 0;
      return sortOrder === "latest" ? bTime - aTime : aTime - bTime;
    });

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50/50 via-white to-cyan-50/50 pb-20 font-sans">
      <AppHeader />
      <main className="mx-auto max-w-[1400px] px-4 py-8">
        {/* Top Control Bar */}
        <div className="mb-10 flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex w-full items-center justify-start md:w-1/3">
            <button onClick={() => window.history.back()} className="flex items-center gap-2 text-sm font-bold text-slate-500 transition-colors hover:text-indigo-600">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
          </div>

          <div className="flex items-center rounded-full bg-slate-100/80 p-1 shadow-inner md:w-auto md:justify-center">
            <button 
              onClick={() => setActiveTab("regular")}
              className={`rounded-full px-6 py-2 text-sm font-bold transition-all ${activeTab === "regular" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
            >
              All Sessions
            </button>
            <button 
              onClick={() => setActiveTab("split")}
              className={`rounded-full px-6 py-2 text-sm font-bold transition-all ${activeTab === "split" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
            >
              Split Bills
            </button>
            <button 
              onClick={() => setActiveTab("group")}
              className={`rounded-full px-6 py-2 text-sm font-bold transition-all ${activeTab === "group" ? "bg-white text-emerald-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
            >
              Group Bills
            </button>
          </div>

          <div className="flex w-full items-center justify-end gap-3 md:w-1/3">
            <div className="relative">
              <select 
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value)}
                className="cursor-pointer appearance-none rounded-full border border-slate-100 bg-white px-5 py-2.5 pr-10 text-sm font-bold text-slate-700 shadow-sm outline-none transition-colors hover:border-slate-200"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
            
            <div className="relative">
              <select 
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="cursor-pointer appearance-none rounded-full border border-slate-100 bg-white px-5 py-2.5 pr-10 text-sm font-bold text-slate-700 shadow-sm outline-none transition-colors hover:border-slate-200"
              >
                <option value="latest">Latest First</option>
                <option value="oldest">Oldest First</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        </div>

        {/* Summary Stats */}
        {filteredAndSorted.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-100">
            <div className="text-sm font-bold text-slate-500">
              <span className="text-indigo-600 font-black text-lg">{filteredAndSorted.length}</span> Sessions Found
            </div>
            <div className="h-4 w-px bg-slate-200 hidden sm:block"></div>
            <div className="text-sm font-bold text-slate-500">
              <span className="text-emerald-600 font-black text-lg">
                {filteredAndSorted.reduce((acc, s) => acc + (s.menuOrders ? Object.values(s.menuOrders).reduce((a: any, q: any) => a + q, 0) : 0), 0)}
              </span> Total Menu Items Ordered
            </div>
            <div className="h-4 w-px bg-slate-200 hidden sm:block"></div>
            <div className="text-sm font-bold text-slate-500">
              <span className="text-amber-600 font-black text-lg">
                ₹{filteredAndSorted.reduce((acc, s) => acc + computeBill(s, s.endedAt || Date.now()).total, 0).toFixed(2)}
              </span> Total Revenue
            </div>
          </div>
        )}

        {/* Grid */}
        {filteredAndSorted.length === 0 ? (
          <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-3xl bg-white/50 p-12 text-center text-slate-400">
            <Clock className="mb-4 h-12 w-12 opacity-40" />
            <p className="text-lg font-bold text-slate-600">No sessions yet</p>
            <p className="mt-1 text-sm">Completed sessions will appear here.</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredAndSorted.map((s) => {
              const bill = computeBill(s, s.endedAt || Date.now());
              const durMs = (s.endedAt || Date.now()) - s.startedAt;
              const dateStr = new Date(s.startedAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
              
              const formatTime = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
              const startTime = formatTime(s.startedAt);
              const endTime = s.endedAt ? formatTime(s.endedAt) : '...';
              
              return (
                <div key={s.id} className="flex flex-col justify-between rounded-3xl bg-white p-5 shadow-lg shadow-slate-200/50 transition-transform hover:-translate-y-1">
                  <div>
                    <div className="mb-3 flex items-start justify-between">
                      <h3 className="truncate pr-2 text-lg font-black uppercase text-slate-900">{s.customerName}</h3>
                      {s.status === 'cancelled' ? (
                        <span className="shrink-0 rounded bg-red-50 px-2 py-0.5 text-[10px] font-bold uppercase text-red-500">CANCELLED</span>
                      ) : (
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-500">
                            T: {s.tableIds.join(",")}
                          </span>
                          {s.menuOrders && Object.values(s.menuOrders).reduce((a: any, b: any) => a + b, 0) > 0 && (
                            <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-600">
                              {Object.values(s.menuOrders).reduce((a: any, b: any) => a + b, 0)} Items
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    
                    <div className="mb-1 text-[11px] font-bold text-slate-400">{dateStr}</div>
                    
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                      <Clock className="h-3 w-3" />
                      <span>{startTime} - {endTime} ({Math.round(durMs / 60000)}m)</span>
                    </div>
                  </div>
                  
                  <div className="mt-4">
                    <div className="mb-4 flex items-end justify-between border-t border-slate-100 pt-3">
                      <div className="flex flex-col gap-0.5">
                        <div className="text-[12px] font-bold text-slate-500">
                          {s.persons ? s.persons.filter(p => p.kind !== 'cafe_only').length : s.adults + s.kids + (s.kidsAbove10 || 0)} heads
                        </div>
                      </div>
                      <div className="tabular-nums text-[18px] font-black text-emerald-500">₹{bill.total.toFixed(2)}</div>
                    </div>

                    <Link 
                      to="/bill/$id" 
                      params={{ id: s.id }} 
                      search={{ mode: activeTab === "regular" ? "normal" : activeTab }}
                      className={`block w-full rounded-xl py-2.5 text-center text-sm font-bold transition-all active:scale-95 ${
                        activeTab === "split" 
                          ? "bg-indigo-600 text-white shadow-md shadow-indigo-200 hover:bg-indigo-700" 
                          : activeTab === "group"
                          ? "bg-emerald-600 text-white shadow-md shadow-emerald-200 hover:bg-emerald-700"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {activeTab === "split" ? "Split Bill" : activeTab === "group" ? "Group Bill" : "Regular Bill"}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
