import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, Printer, SplitSquareHorizontal, LayoutList, Users } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { AppHeader } from "@/components/AppHeader";
import { RequireAuth } from "@/components/AuthGuard";
import { sessionsApi } from "@/lib/sessions";
import { computeBill, formatDuration, formatDurationMin, ensurePersons, chargeForPerson, fmtDuration } from "@/lib/billing";

export const Route = createFileRoute("/bill/$id")({
  component: () => (<RequireAuth><BillPage /></RequireAuth>),
  validateSearch: (search: Record<string, unknown>) => {
    return {
      mode: search.mode as string | undefined,
    }
  }
});

function BillPage() {
  const { id } = Route.useParams();
  const { mode } = Route.useSearch();
  const nav = useNavigate();
  const [viewMode, setViewMode] = useState<"normal" | "split" | "group">(mode === "split" ? "split" : mode === "group" ? "group" : "normal");
  const session = useMemo(() => sessionsApi.list().find((s) => s.id === id), [id]);

  if (!session) {
    return (
      <div className="min-h-screen bg-background/50 animate-fade-in">
        <AppHeader />
        <main className="mx-auto max-w-md px-4 py-24 text-center">
          <div className="glass rounded-3xl p-12 shadow-2xl">
            <p className="text-lg font-medium text-muted-foreground">Bill not found.</p>
            <button 
              onClick={() => nav({ to: "/" })} 
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2 font-semibold text-primary-foreground transition-transform hover:scale-105 active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" /> Return to Dashboard
            </button>
          </div>
        </main>
      </div>
    );
  }

  const endedAt = session.endedAt ?? Date.now();
  const bill = computeBill(session, endedAt);
  const allPersons = ensurePersons(session);
  
  // Categorize lines
  const cafeLines = bill.lines.filter(l => !l.label.startsWith("Person "));
  const cafeSubtotal = cafeLines.reduce((sum, l) => sum + l.amount, 0);

  const charges = allPersons.map(p => chargeForPerson(p, endedAt, session.pricing.subsequentRate ?? 99));

  // NORMAL BILL COMPUTATION
  const normalBillLines: { label: string, qty: number, rate: number, amt: number }[] = [];
  const fhGroups = new Map<number, { count: number, amt: number, label: string }>();
  for (const c of charges) {
    if (c.firstHourAmt > 0) {
      const typeLabel = c.person.kind === "adult" ? "ADULT" : c.person.kind === "kid" ? "KID <10" : c.person.kind === "kid_above_10" ? "KID >10" : c.person.kind === "games_only" ? "GAMES ONLY" : "CAFE ONLY";
      const key = c.person.firstHourRate;
      if (!fhGroups.has(key)) {
        fhGroups.set(key, { count: 0, amt: 0, label: typeLabel });
      }
      fhGroups.get(key)!.count += 1;
      fhGroups.get(key)!.amt += c.firstHourAmt;
    }
  }
  fhGroups.forEach((v, rate) => {
    normalBillLines.push({ label: `${v.label} PKG`, qty: v.count, rate: rate, amt: v.amt });
  });

  const totalExtraAmt = charges.reduce((acc, c) => acc + c.extraAmt, 0);
  if (totalExtraAmt > 0) {
    normalBillLines.push({ label: `EXTRA TIME`, qty: 0, rate: 0, amt: totalExtraAmt });
  }

  // GROUP BILL COMPUTATION
  const groupMap = new Map<number, { label: string, count: number, firstHourAmt: number, extraAmt: number, presentMs: number, extraMs: number, firstHourRate: number }>();
  
  charges.forEach((c) => {
    const rate = c.person.firstHourRate;
    if (!groupMap.has(rate)) {
      groupMap.set(rate, {
        label: `GROUP ${groupMap.size + 1}`,
        count: 0,
        firstHourAmt: 0,
        extraAmt: 0,
        presentMs: c.presentMs,
        extraMs: c.extraMs,
        firstHourRate: rate
      });
    }
    const g = groupMap.get(rate)!;
    g.count += 1;
    g.firstHourAmt += c.firstHourAmt;
    g.extraAmt += c.extraAmt;
    g.presentMs = Math.max(g.presentMs, c.presentMs);
    g.extraMs = Math.max(g.extraMs, c.extraMs);
  });
  
  const groupCharges = Array.from(groupMap.values());

  const formatReceiptDuration = (ms: number) => {
    const totalMinutes = Math.floor(ms / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return `${hours.toString().padStart(2, '0')}.${mins.toString().padStart(2, '0')} HR`;
  };

  const formatDateOnly = (date: number) => {
    const d = new Date(date);
    return `${d.getDate().toString().padStart(2, '0')}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getFullYear()}`;
  };

  const formatTime = (date: number) => {
    return new Date(date).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    }).toUpperCase();
  };

  return (
    <div className="min-h-screen bg-slate-100 selection:bg-primary/20 pb-20 font-sans">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400..700;1,400..700&display=swap');
        body { font-family: 'Inter', system-ui, -apple-system, sans-serif; }
        
        #thermal-receipt, #thermal-receipt * {
          font-family: 'Times New Roman', Times, serif !important;
        }

        @media print {
          @page { size: 80mm auto; margin: 0; }
          html, body { 
            background: #fff !important; 
            margin: 0 !important; 
            padding: 0 !important; 
            -webkit-print-color-adjust: exact; 
            print-color-adjust: exact; 
          }
          body * { visibility: hidden !important; }
          #thermal-receipt, #thermal-receipt * { 
            visibility: visible !important; 
            color: #000 !important; 
            background: transparent !important;
            box-shadow: none !important;
            border-color: #000 !important;
          }
          #thermal-receipt {
            position: absolute; left: 0; top: 0;
            width: 80mm !important; 
            max-width: 80mm !important;
            padding: 4mm 4mm 20mm 4mm !important;
            box-sizing: border-box !important;
            background: #fff !important;
            border-radius: 0 !important;
            margin: 0 !important;
          }
          .print-hidden { display: none !important; }
        }
      `}</style>

      <AppHeader />
      
      <main className="mx-auto max-w-2xl px-4 py-8 animate-reveal-up">
        <div className="mb-8 flex items-center justify-between print-hidden flex-wrap gap-4">
          <button 
            onClick={() => window.history.back()} 
            className="group flex items-center gap-3 text-sm font-bold text-slate-500 transition-colors hover:text-indigo-600"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm transition-colors group-hover:bg-indigo-50">
              <ArrowLeft className="h-4 w-4" />
            </div>
            Back to Dashboard
          </button>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setViewMode(v => v === "normal" ? "split" : v === "split" ? "group" : "normal")} 
              className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold shadow-lg transition-all hover:scale-105 active:scale-95 ${
                viewMode === "split" ? "bg-amber-500 text-white shadow-amber-200" : viewMode === "group" ? "bg-emerald-500 text-white shadow-emerald-200" : "bg-white text-indigo-600 shadow-indigo-100"
              }`}
            >
              {viewMode === "normal" && <><LayoutList className="h-4 w-4" /> Normal Mode</>}
              {viewMode === "split" && <><SplitSquareHorizontal className="h-4 w-4" /> Split Mode</>}
              {viewMode === "group" && <><Users className="h-4 w-4" /> Group Mode</>}
            </button>
            <button 
              onClick={() => window.print()} 
              className="flex items-center gap-2 rounded-full bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition-all hover:scale-105 active:scale-95"
            >
              <Printer className="h-4 w-4" /> 
              Print Receipt
            </button>
          </div>
        </div>

        <article 
          id="thermal-receipt" 
          className="relative mx-auto w-[80mm] bg-white px-4 py-8 text-black shadow-2xl overflow-hidden box-border"
        >
          {/* Header */}
          <header className="flex flex-col items-center text-center">
            <div className="mb-2">
               <img src="/logo.png" alt="The PlayHouse Logo" className="h-[70px] w-[70px] object-contain grayscale contrast-150" />
            </div>
            
            <h1 className="mt-1 text-[24px] font-black tracking-tight text-black leading-none">
              The PlayHouse
            </h1>
            <p className="text-[14px] font-bold text-black mt-0.5">
              Board Game Cafe
            </p>
            
            <div className="mt-3 text-[13px] font-bold text-black leading-[1.3] text-center">
              <p>1st Floor, Standard Towers,</p>
              <p>288 A, PeriyarNagar,Cbe,</p>
              <p>TN- 641004</p>
            </div>
            
            <div className="mt-3 inline-flex items-center justify-center rounded-full bg-gray-200 px-6 py-1">
              <span className="text-[12px] font-bold text-black uppercase tracking-widest">
                {viewMode === "split" ? "SPLIT RECEIPT" : viewMode === "group" ? "GROUP RECEIPT" : "RECEIPT"}
              </span>
            </div>
          </header>

          <div className="mt-3 w-full border-t-[3px] border-black" />

          {/* Basic Info */}
          <div className="mt-3 space-y-1 text-[13px] font-bold text-black px-1">
            <div className="flex justify-between items-center">
              <span className="uppercase">BILL ID</span>
              <span className="uppercase">{bill.sessionId.slice(-6).toUpperCase() || "NIL"}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="uppercase">CUSTOMER</span>
              <span className="uppercase">{bill.customerName}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="uppercase">TABLE (S)</span>
              <span className="uppercase">TABLE {bill.tables.join(", ") || "—"}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="uppercase">DATE</span>
              <span className="uppercase">{formatDateOnly(bill.startedAt)}</span>
            </div>
          </div>

          <div className="mt-3 flex flex-col px-1">
            <span className="text-[13px] font-bold uppercase text-black">SESSION TIMING</span>
            <div className="mt-0.5 flex items-center justify-between">
              <span className="text-[14px] font-bold">{formatTime(bill.startedAt)} - {formatTime(bill.endedAt)}</span>
              <span className="text-[14px] font-bold">({formatReceiptDuration(bill.endedAt - bill.startedAt)})</span>
            </div>
          </div>

          <div className="mt-3 w-full border-t-[3px] border-black" />

          {/* Gaming Charges */}
          <section className="mt-4 px-1">
            {viewMode === "split" && (
              <>
                <div className="flex flex-col mb-3">
                  <h3 className="text-[14px] font-bold uppercase text-black leading-none">GAMING BREAKDOWN</h3>
                  <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-black">DETAILED HOURLY SPLIT</p>
                  <p className="mt-0.5 text-[9px] font-bold uppercase text-black">FLAT 149(FIRST HOUR) AND NXT HOUR ₹{session.pricing.subsequentRate ?? 99} PRO RATA</p>
                </div>

                <div className="space-y-3">
                  {allPersons.map((p: any, idx: number) => {
                    const charge = chargeForPerson(p, endedAt, session.pricing.subsequentRate ?? 99);
                    const typeLabel = p.kind === "adult" ? "ADULT" : p.kind === "kid" ? "KID <10" : p.kind === "kid_above_10" ? "KID >10" : p.kind === "games_only" ? "GAMES ONLY" : p.kind === "cafe_only" ? "CAFE ONLY" : "GUEST";
                    
                    const formatDur = (ms: number) => {
                      const m = Math.floor(ms / 60000);
                      const h = Math.floor(m / 60);
                      const mins = m % 60;
                      if (h > 0 && mins === 0) return `${h}H`;
                      if (h === 0) return `${mins}M`;
                      return `${h}H ${mins}M`;
                    };

                    return (
                      <div key={p.id} className="flex flex-col">
                        <div className="flex items-center gap-2 text-[13px] font-bold uppercase mb-1">
                          <span className="text-[14px]">{idx + 1}.</span>
                          <span>{idx === 0 ? session.customerName : `GUEST ${idx + 1} (${typeLabel})`}</span>
                        </div>
                        
                        <div className="flex justify-between items-center text-[11px] font-bold uppercase">
                          <span className="w-[60px]">1ST HOUR</span>
                          <span className="w-[30px] text-center">{formatDur(charge.firstHourMs)}</span>
                          <span className="w-[60px] text-center">₹{p.firstHourRate}/HR</span>
                          <span className="w-[60px] text-right">₹{charge.firstHourAmt.toFixed(2)}</span>
                        </div>
                        
                        {charge.extraMs > 0 && (
                          <div className="flex justify-between items-center text-[11px] font-bold uppercase mt-1">
                            <span className="w-[60px]">EXT. TIME</span>
                            <span className="w-[30px] text-center">{formatDur(charge.extraMs)}</span>
                            <span className="w-[60px] text-center">₹{session.pricing.subsequentRate ?? 99}/HR</span>
                            <span className="w-[60px] text-right">₹{charge.extraAmt.toFixed(2)}</span>
                          </div>
                        )}
                        
                        {idx < allPersons.length - 1 && (
                          <div className="w-full border-t border-black border-dashed opacity-30 mt-3" />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 w-full border-t-[2px] border-black border-dashed" />
                
                <div className="mt-2 flex items-center justify-end gap-4">
                  <span className="text-[13px] font-bold uppercase text-black">TOTAL GAMING:</span>
                  <span className="text-[14px] font-black text-black">₹{charges.reduce((acc, c) => acc + c.total, 0).toFixed(2)}</span>
                </div>
                
                <div className="mt-2 w-full border-t-[3px] border-black" />

                <div className="mt-3 flex flex-col mb-3">
                  <h3 className="text-[13px] font-bold uppercase text-black leading-none">PER PERSON SUMMARY</h3>
                </div>

                <div className="flex justify-end gap-1 text-[10px] font-bold uppercase mb-2">
                  <span className="w-[55px] text-center">TIME</span>
                  <span className="w-[60px] text-center">RATE</span>
                  <span className="w-[48px] text-right">AMOUNT</span>
                </div>

                <div className="space-y-2">
                  {allPersons.map((p: any, idx: number) => {
                    const charge = chargeForPerson(p, endedAt, session.pricing.subsequentRate ?? 99);
                    const name = idx === 0 ? session.customerName : `GUEST ${idx + 1}`;
                    
                    return (
                      <div key={p.id} className="flex justify-between items-center text-[11px] font-bold uppercase">
                        <div className="flex items-center gap-1.5 flex-1 min-w-0 pr-2">
                          <span className="text-[12px]">{idx + 1}.</span>
                          <span className="whitespace-nowrap text-[10px] tracking-tight">{name}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="w-[55px] text-center">({formatReceiptDuration(charge.presentMs).replace(' HR', 'HR')})</span>
                          <span className="w-[60px] text-center">(RS.{p.firstHourRate}{charge.extraMs > 0 ? `+${session.pricing.subsequentRate ?? 99}` : ''})</span>
                          <span className="w-[48px] text-right text-[12px]">₹{charge.total.toFixed(2)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {viewMode === "group" && (
              <>
                <div className="flex flex-col mb-4">
                  <h3 className="text-[14px] font-bold uppercase text-black leading-none">GAMING CHARGES</h3>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-black">FULL SESSIONS + EARLY DEPARTURE</p>
                </div>

                <div className="flex justify-end gap-1 text-[11px] font-bold uppercase mb-2">
                  <span className="w-[55px] text-center">TIME</span>
                  <span className="w-[60px] text-center">RATE</span>
                  <span className="w-[48px] text-right">AMOUNT</span>
                </div>

                <div className="space-y-2">
                  {groupCharges.map(g => (
                    <div key={g.label} className="flex flex-col gap-2">
                      <div className="flex justify-between items-center text-[12px] font-bold uppercase">
                        <div className="flex items-center gap-1.5 flex-1 min-w-0 pr-2">
                          <span className="whitespace-nowrap text-[12px] font-black tracking-tight">{g.label} X {g.count}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="w-[55px] text-center text-[11px]">({formatReceiptDuration(g.presentMs).replace(' HR', 'HR')})</span>
                          <span className="w-[60px] text-center text-[10px]">(RS.{g.firstHourRate})</span>
                          <span className="w-[48px] text-right text-[12px]">₹{g.firstHourAmt.toFixed(2)}</span>
                        </div>
                      </div>
                      
                      {g.extraAmt > 0 && (
                        <div className="flex justify-between items-center text-[12px] font-bold uppercase">
                          <div className="flex items-center gap-1.5 flex-1 min-w-0 pr-2">
                            <span className="whitespace-nowrap text-[12px] font-black tracking-tight">{g.label} X {g.count}</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="w-[55px] text-center text-[11px]">({formatDurationMin(g.extraMs).replace(' M', ' MIN')})</span>
                            <span className="w-[60px] text-center text-[10px]">(RS.{session.pricing.subsequentRate ?? 99})</span>
                            <span className="w-[48px] text-right text-[12px]">₹{g.extraAmt.toFixed(2)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {groupCharges.length === 0 && (
                     <div className="text-[13px] font-bold uppercase text-black">NO GAMING CHARGES</div>
                  )}
                </div>
              </>
            )}

            {viewMode === "normal" && (
              <>
                <div className="flex flex-col mb-4">
                  <h3 className="text-[14px] font-bold uppercase text-black leading-none">GAMING CHARGES</h3>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-black">FULL SESSIONS + EARLY DEPARTURE</p>
                  <p className="mt-0.5 text-[9px] font-bold uppercase text-black">FLAT 149(FIRST HOUR) AND NXT HOUR ₹{session.pricing.subsequentRate ?? 99} PRO RATA</p>
                </div>

                <div className="flex justify-end gap-1 text-[11px] font-bold uppercase mb-2">
                  <span className="w-[55px] text-center">TIME</span>
                  <span className="w-[60px] text-center">RATE</span>
                  <span className="w-[48px] text-right">AMOUNT</span>
                </div>

                <div className="space-y-2">
                  {allPersons.map((p: any, idx: number) => {
                    const charge = chargeForPerson(p, endedAt, session.pricing.subsequentRate ?? 99);
                    const name = idx === 0 ? session.customerName : `GUEST ${idx + 1}`;
                    
                    return (
                      <div key={p.id} className="flex justify-between items-center text-[12px] font-bold uppercase">
                        <div className="flex items-center gap-1.5 flex-1 min-w-0 pr-2">
                          <span className="text-[12px] font-black">{idx + 1}.</span>
                          <span className="whitespace-nowrap text-[11px] tracking-tight overflow-hidden">{name}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="w-[55px] text-center text-[11px]">({formatReceiptDuration(charge.presentMs).replace(' HR', 'HR')})</span>
                          <span className="w-[60px] text-center text-[10px]">(RS.{p.firstHourRate}{charge.extraMs > 0 ? `+${session.pricing.subsequentRate ?? 99}` : ''})</span>
                          <span className="w-[48px] text-right text-[12px]">₹{charge.total.toFixed(2)}</span>
                        </div>
                      </div>
                    );
                  })}
                  {allPersons.length === 0 && (
                     <div className="text-[13px] font-bold uppercase text-black">NO GAMING CHARGES</div>
                  )}
                </div>
              </>
            )}

            <div className="mt-4 flex items-center justify-end gap-4 pt-1">
              <span className="text-[13px] font-bold uppercase text-black">TOTAL:</span>
              <span className="text-[14px] font-black text-black">₹{charges.reduce((acc, c) => acc + c.total, 0).toFixed(2)}</span>
            </div>
          </section>

          {/* Cafe Subtotal (if exists) */}
          {cafeLines.length > 0 && (
            <section className="mt-4 px-1">
              <div className="mb-3 flex flex-col">
                <h3 className="text-[14px] font-bold uppercase text-black leading-none">CAFE ITEMS</h3>
              </div>
              <div className="space-y-2">
                {cafeLines.map((l, i) => (
                  <div key={i} className="flex items-center justify-between text-[13px] font-bold">
                    <span className="flex-1 truncate pr-2 uppercase">{l.label}</span>
                    <span className="w-12 text-right">x{l.qty}</span>
                    <span className="w-[60px] text-right">₹{l.amount.toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-end gap-4 border-t border-black border-dashed pt-3">
                <span className="text-[13px] font-bold uppercase text-black">CAFE TOTAL:</span>
                <span className="text-[14px] font-black text-black">₹{cafeSubtotal.toFixed(2)}</span>
              </div>
            </section>
          )}

          <div className="mt-3 flex items-center justify-end gap-4 border-t-[2px] border-black pt-3 px-1">
            <span className="text-[14px] font-black uppercase text-black">GRAND TOTAL:</span>
            <span className="text-[15px] font-black text-black">₹{bill.total.toFixed(2)}</span>
          </div>

          <div className="mt-4 w-full border-t-[3px] border-black" />

          {/* QR Section */}
          <div className="mt-4 flex flex-col items-center pb-2">
            <div className="p-1">
              <img src="/payment-qr.png" alt="Scan to Pay QR Code" className="h-[120px] w-[120px] object-contain grayscale contrast-150" />
            </div>
            <div className="mt-1 text-center flex flex-col items-center">
              <p className="text-[10px] font-bold text-black mb-0.5">theplayhouse133@dfh</p>
              <p className="text-[12px] font-bold text-black uppercase mb-1">THE PLAYHOUSE</p>
              <p className="text-[14px] font-bold uppercase text-black">
                SCAN TO PAY
              </p>
            </div>
          </div>

          <div className="mt-4 w-full border-t-[3px] border-black" />

          <footer className="mt-4 pb-2 text-center text-[13px] font-bold uppercase leading-relaxed text-black">
            <p>THANK YOU FOR VISITING</p>
            <p>THE PLAYHOUSE</p>
            <p>COME BACK AND PLAY</p>
            <p>AGAIN SOON</p>
          </footer>
        </article>
      </main>
    </div>
  );
}
