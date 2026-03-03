"use client";

import { useEffect, useState } from "react";
import { Search, Archive, X, FileText, Pill } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface ArchivedVisit {
  id: string;
  created_at: string;
  status_enum: string;
  patient: {
    name: string;
    phone: string;
    uhid: string;
  };
  diagnosis: string;
  pharmacy_invoices: any[];
  prescriptions?: any[];
}

export default function HistoryDashboard() {
  const [currentTime, setCurrentTime] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [archivedVisits, setArchivedVisits] = useState<ArchivedVisit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedVisit, setSelectedVisit] = useState<ArchivedVisit | null>(null);

  useEffect(() => {
    const updateTime = () => setCurrentTime(new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }));
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch("http://localhost:4000/api/patients/history");
        if (res.ok) {
          const data = await res.json();
          setArchivedVisits(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const filteredVisits = archivedVisits.filter(v => 
    v.patient?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.patient?.phone.includes(searchQuery)
  );

  return (
    <div className="flex flex-col h-full space-y-6">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white mb-1">
            Patient History
          </h1>
          <p className="text-secondary text-sm">
            Archived Visits & Records
          </p>
        </div>
        <div className="text-secondary text-sm font-medium tracking-wide">
          {currentTime}
        </div>
      </header>

      <div className="flex gap-4 items-center">
        <div className="relative flex-1 max-w-md">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-secondary/50" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-surface-elevated border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50 placeholder:text-secondary/50"
            placeholder="Search patient name or phone..."
          />
        </div>
      </div>

      <div className="flex-1 bg-surface-elevated border border-white/5 rounded-xl overflow-hidden flex flex-col">
        <div className="grid grid-cols-12 gap-4 p-4 border-b border-white/5 bg-white/[0.02] text-xs font-semibold text-secondary uppercase tracking-wider">
          <div className="col-span-3">Patient</div>
          <div className="col-span-3">Date & Time</div>
          <div className="col-span-4">Diagnosis & Rx</div>
          <div className="col-span-2 text-right">Status</div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoading ? (
            <div className="h-full flex flex-col items-center justify-center text-secondary/50 text-sm">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
              Loading history...
            </div>
          ) : filteredVisits.length === 0 ? (
             <div className="h-full flex flex-col items-center justify-center text-secondary/50 space-y-4">
              <Archive className="w-12 h-12 opacity-20" />
              <p>No archived records found.</p>
            </div>
          ) : (
            filteredVisits.map((visit) => (
              <div 
                key={visit.id} 
                onClick={() => setSelectedVisit(visit)}
                className="grid grid-cols-12 gap-4 p-4 bg-surface border border-white/5 rounded-lg items-center hover:bg-white/[0.04] transition-colors cursor-pointer"
              >
                <div className="col-span-3">
                  <p className="text-sm font-medium text-white">{visit.patient?.name}</p>
                  <p className="text-xs text-secondary">{visit.patient?.phone}</p>
                </div>
                <div className="col-span-3 text-sm text-secondary">
                  {new Date(visit.created_at).toLocaleString()}
                </div>
                <div className="col-span-4 flex flex-col gap-1 pr-4">
                  <div className="text-sm text-white truncate">
                    {visit.diagnosis || "No diagnosis logged"}
                  </div>
                  {visit.prescriptions && visit.prescriptions.flatMap((rx: any) => rx.items || []).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {visit.prescriptions.flatMap((rx: any) => rx.items || []).map((item: any, idx: number) => (
                        <span key={idx} className="bg-white/5 border border-white/10 px-1.5 py-0.5 rounded text-[10px] text-white/80 whitespace-nowrap">
                          {item.medication?.brand_name || 'Rx'} <span className="text-white/40 ml-0.5">x{item.prescribed_qty}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="col-span-2 flex justify-end">
                   <span className="px-2 py-1 bg-white/5 border border-status-success/30 rounded-full text-[10px] text-status-success font-medium tracking-widest pl-2">
                     {visit.status_enum}
                   </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <AnimatePresence>
        {selectedVisit && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface-elevated border border-white/10 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="flex items-center justify-between p-6 border-b border-white/10">
                <div>
                  <h2 className="text-xl font-semibold text-white">Visit Record</h2>
                  <p className="text-sm text-secondary mt-1">
                    Patient: <span className="text-white font-medium">{selectedVisit.patient?.name}</span> ({selectedVisit.patient?.phone})
                  </p>
                </div>
                <button 
                  onClick={() => setSelectedVisit(null)}
                  className="p-2 text-secondary hover:text-white hover:bg-white/5 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto flex-1 space-y-6">
                <div>
                  <h3 className="text-sm font-medium text-secondary flex items-center gap-2 mb-3">
                    <FileText className="w-4 h-4" /> Consultation Details
                  </h3>
                  <div className="bg-white/[0.02] border border-white/5 rounded-lg p-4">
                    <p className="text-sm text-white">
                      <span className="text-secondary mr-2">Diagnosis:</span>
                      {selectedVisit.diagnosis || "No diagnosis recorded"}
                    </p>
                    <p className="text-sm text-white mt-2">
                      <span className="text-secondary mr-2">Date:</span>
                      {new Date(selectedVisit.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-secondary flex items-center gap-2 mb-3">
                    <Pill className="w-4 h-4" /> Pharmacy & Billing
                  </h3>
                  <div className="bg-white/[0.02] border border-white/5 rounded-lg p-4">
                    {selectedVisit.pharmacy_invoices && selectedVisit.pharmacy_invoices.length > 0 ? (
                      <div className="space-y-2">
                        {selectedVisit.pharmacy_invoices.map((inv, idx) => (
                          <div key={idx} className="flex justify-between text-sm">
                            <span className="text-secondary">Pharmacy Invoice #{inv.id.substring(0,8)}</span>
                            <span className="text-white font-medium">₹{Number(inv.total_amount).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-secondary">No pharmacy invoices for this visit.</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-white/10 bg-black/20 flex justify-end">
                <button
                  onClick={() => setSelectedVisit(null)}
                  className="px-5 py-2.5 bg-white/10 text-white text-sm font-medium rounded-lg hover:bg-white/20 transition-all"
                >
                  Close Record
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
