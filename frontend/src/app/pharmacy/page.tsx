"use client";

import { useEffect, useState } from "react";
import { useQueueStore } from "@/store/queue";
import { Visit } from "@/store/queue";
import { Clock, Search, Pill } from "lucide-react";
import OrderDispenseModal from "@/components/OrderDispenseModal";

export default function PharmacyDashboard() {
  const [currentTime, setCurrentTime] = useState("");
  const { waitingQueue } = useQueueStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);

  useEffect(() => {
    const updateTime = () => setCurrentTime(new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }));
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  // In Pharmacy, we care about patients who are COMPLETED (by the doctor) 
  // and need meds, OR already DISPENSED (we'll add that status later).
  const pendingOrders = waitingQueue.filter((v: Visit) => {
    if (v.status_enum !== "COMPLETED") return false;
    if (!v.prescriptions || v.prescriptions.length === 0) return false;
    return v.prescriptions.some((rx: any) => rx.status_enum === "PENDING");
  });

  const filteredOrders = pendingOrders.filter((v: Visit) => 
    v.patient?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.patient?.phone.includes(searchQuery)
  );

  const handleDispenseComplete = async () => {
    // Backend will emit the queue update
    setSelectedVisit(null);
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white mb-1">
            Pharmacy Dispensing
          </h1>
          <p className="text-secondary text-sm">
            Pending Orders & Fulfillment
          </p>
        </div>
        <div className="text-secondary text-sm font-medium tracking-wide">
          {currentTime}
        </div>
      </header>

      {/* Top Bar Actions */}
      <div className="flex gap-4 items-center">
        <div className="relative flex-1 max-w-md">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-secondary/50" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-surface-elevated border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all placeholder:text-secondary/50"
            placeholder="Search patient name or phone..."
          />
        </div>
      </div>

      {/* Main Fulfillment Table */}
      <div className="flex-1 bg-surface-elevated border border-white/5 rounded-xl overflow-hidden flex flex-col">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 p-4 border-b border-white/5 bg-white/[0.02] text-xs font-semibold text-secondary uppercase tracking-wider">
          <div className="col-span-3">Patient</div>
          <div className="col-span-2">Time</div>
          <div className="col-span-5">Prescriptions</div>
          <div className="col-span-2 text-right">Action</div>
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredOrders.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-secondary/50 space-y-4">
              <Pill className="w-12 h-12 opacity-20" />
              <p>No pending orders to fulfill.</p>
            </div>
          ) : (
            filteredOrders.map((visit: Visit) => (
              <div 
                key={visit.id} 
                onClick={() => setSelectedVisit(visit)}
                className="grid grid-cols-12 gap-4 p-4 bg-surface border border-white/5 rounded-lg items-center hover:bg-white/[0.04] transition-colors cursor-pointer"
              >
                
                {/* Patient Info */}
                <div className="col-span-3">
                  <p className="text-sm font-medium text-white">{visit.patient?.name}</p>
                  <p className="text-xs text-secondary">{visit.patient?.phone}</p>
                </div>

                {/* Status/Time */}
                <div className="col-span-2 flex items-center space-x-2 text-status-warning text-sm">
                  <Clock className="w-4 h-4" />
                  <span>Waiting</span>
                </div>

                {/* Prescriptions Summary */}
                <div className="col-span-5">
                   <div className="flex flex-wrap gap-2 text-sm text-secondary">
                     {visit.prescriptions?.flatMap((rx: any) => rx.items || []).length ? (
                       visit.prescriptions.flatMap((rx: any) => rx.items || []).map((item: any, idx: number) => (
                         <span key={idx} className="bg-white/5 border border-white/10 px-2 py-0.5 rounded text-xs text-white/90">
                           {item.medication?.brand_name || 'Medication'} <span className="text-white/40 ml-0.5">x{item.prescribed_qty}</span>
                         </span>
                       ))
                     ) : (
                       <span className="truncate block">
                         {visit.diagnosis ? `Rx for: ${visit.diagnosis}` : "View prescriptions ->"}
                       </span>
                     )}
                   </div>
                </div>

                {/* Action button */}
                <div className="col-span-2 flex justify-end">
                  <button 
                    className="px-4 py-2 bg-primary/10 text-primary hover:bg-primary/20 hover:text-white transition-colors rounded-lg text-sm font-medium flex justify-center items-center pointer-events-none"
                  >
                    Review Order
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <OrderDispenseModal
        visit={selectedVisit}
        isOpen={!!selectedVisit}
        onClose={() => setSelectedVisit(null)}
        onDispense={handleDispenseComplete}
      />
    </div>
  );
}
