"use client";

import { useEffect, useState } from "react";
import { useQueueStore, Visit } from "@/store/queue";
import { Search, IndianRupee, Receipt, CheckCircle2 } from "lucide-react";

export default function BillingDashboard() {
  const [currentTime, setCurrentTime] = useState("");
  const { waitingQueue } = useQueueStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCheckout, setActiveCheckout] = useState<Visit | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    const updateTime = () => setCurrentTime(new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }));
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  // In Billing, we care about patients whose consultation is COMPLETED.
  // We check if they have a DISPENSED pharmacy order to add to their bill.
  // This MVP assumes flat fee of ₹500 for consultation.
  const activeBills = waitingQueue.filter((v: Visit) => {
    if (v.status_enum !== "COMPLETED") return false;
    
    // If prescriptions exist, patient cannot be billed until pharmacy dispenses them
    if (v.prescriptions && v.prescriptions.length > 0) {
      if (v.prescriptions.some((rx: any) => rx.status_enum === "PENDING")) {
        return false;
      }
    }
    return true;
  });

  const filteredBills = activeBills.filter((v: Visit) => 
    v.patient?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.patient?.phone.includes(searchQuery)
  );

  const handleCheckout = async () => {
    if (!activeCheckout) return;
    setIsProcessing(true);
    try {
      // In a real app we'd have a POST /api/billing/checkout endpoint
      // and we would mark the visit as ARCHIVED or PAID.
      // For this MVP, we will call the existing status update to fake archiving it out of the queue.
      const res = await fetch(`http://localhost:4000/api/patients/${activeCheckout.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status_enum: "ARCHIVED" }) // Assuming we added ARCHIVED, or we just remove via UI
      });
      if (res.ok) {
        setActiveCheckout(null); // It will vanish from queue via socket
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex h-full gap-6">
      {/* Left List */}
      <div className="flex-1 flex flex-col space-y-6">
        <header className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white mb-1">
              Billing & Checkout
            </h1>
            <p className="text-secondary text-sm">
              Consolidated Invoices & Payment Collection
            </p>
          </div>
          <div className="text-secondary text-sm font-medium tracking-wide">
            {currentTime}
          </div>
        </header>

        <div className="relative">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-secondary/50" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-surface-elevated border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50"
            placeholder="Search patient name..."
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-3">
          {filteredBills.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-secondary/50 space-y-4 bg-surface-elevated border border-white/5 rounded-xl">
              <Receipt className="w-12 h-12 opacity-20" />
              <p>No active invoices to process.</p>
            </div>
          ) : (
            filteredBills.map((visit: Visit) => (
              <div 
                key={visit.id} 
                onClick={() => setActiveCheckout(visit)}
                className={`p-4 bg-surface border rounded-lg cursor-pointer transition-all ${activeCheckout?.id === visit.id ? 'border-primary ring-1 ring-primary/50' : 'border-white/5 hover:bg-white/[0.02]'}`}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm font-medium text-white">{visit.patient?.name}</p>
                    <p className="text-xs text-secondary mt-0.5">UID: {visit.patient?.phone}</p>
                  </div>
                  <div className="text-right">
                     <p className="text-xs text-status-warning font-medium">Pending Payment</p>
                     <p className="text-[10px] text-secondary mt-1">Select to view invoice</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right Sidebar - Receipt */}
      <div className="w-[400px] bg-surface-elevated border border-white/10 rounded-xl overflow-hidden flex flex-col">
        <div className="p-6 border-b border-white/10 bg-black/20 text-center">
           <h2 className="text-lg font-semibold text-white tracking-widest">HAVEN CLINIC</h2>
           <p className="text-xs text-secondary mt-1">Tax Invoice & Receipt</p>
        </div>
        
        <div className="flex-1 p-6 overflow-y-auto">
          {!activeCheckout ? (
            <div className="h-full flex flex-col items-center justify-center text-secondary/30">
               <Receipt className="w-16 h-16 mb-4" />
               <p className="text-sm">Select a patient to generate bill</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="text-sm">
                <p className="text-secondary pb-1 border-b border-white/5 mb-2">Billed To</p>
                <p className="text-white font-medium">{activeCheckout.patient?.name}</p>
                <p className="text-secondary">{activeCheckout.patient?.phone}</p>
                <p className="text-secondary mt-2">VisID: <span className="text-[10px]">{activeCheckout.id}</span></p>
              </div>

              <div className="space-y-3">
                <p className="text-secondary pb-1 border-b border-white/5 text-sm">Charges</p>
                
                <div className="flex justify-between text-sm text-white">
                  <span>General Consultation</span>
                  <span>₹500.00</span>
                </div>
                
                <div className="flex justify-between text-sm text-white">
                  <span>Pharmacy (Medications)</span>
                  <span>
                    {activeCheckout.pharmacy_invoices && activeCheckout.pharmacy_invoices.length > 0 
                      ? `₹${activeCheckout.pharmacy_invoices.reduce((sum: number, inv: any) => sum + Number(inv.total_amount), 0).toFixed(2)}`
                      : "₹0.00"}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 border-dashed space-y-2">
                <div className="flex justify-between text-secondary text-sm">
                  <span>Subtotal</span>
                  <span>
                    ₹{(500 + (activeCheckout.pharmacy_invoices?.reduce((sum: number, inv: any) => sum + Number(inv.total_amount), 0) || 0)).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-secondary text-sm">
                  <span>Tax (0%)</span>
                  <span>₹0.00</span>
                </div>
                <div className="flex justify-between text-white text-lg font-semibold pt-2">
                  <span>Total Amount</span>
                  <span>
                    ₹{(500 + (activeCheckout.pharmacy_invoices?.reduce((sum: number, inv: any) => sum + Number(inv.total_amount), 0) || 0)).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-6 border-t border-white/10 bg-black/20">
          <button
            onClick={handleCheckout}
            disabled={!activeCheckout || isProcessing}
            className="w-full px-4 py-3 bg-white text-black text-sm font-semibold rounded-lg hover:bg-white/90 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isProcessing ? (
              <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin"></div>
            ) : (
              <IndianRupee className="w-4 h-4" />
            )}
            <span>{isProcessing ? "Processing..." : "Collect Payment"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
