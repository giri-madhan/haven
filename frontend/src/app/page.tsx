"use client";

import { useState, useEffect } from "react";
import { Search, UserPlus, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useQueueStore, Patient, Visit } from "../store/queue";

export default function ReceptionDashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Registration Form State
  const [formData, setFormData] = useState({
    name: "", phone: "", bpsys: "", bpdia: "", weight: "", temp: ""
  });
  
  // Search Results
  const [searchResults, setSearchResults] = useState<Patient[]>([]);

  // Zustand Store
  const { waitingQueue, addOptimisticVisit, removeVisit } = useQueueStore();

  // Search Debounce Effect
  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      try {
        const res = await fetch(`http://localhost:4000/api/patients/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data);
        }
      } catch (err) {
        console.error("Search failed", err);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const handleRegister = async () => {
    if (!formData.name || !formData.phone) return;
    
    setIsSubmitting(true);
    const tempId = `temp-${Date.now()}`;
    const newVisit = {
      id: tempId,
      patient_uhid: "pending",
      doctor_id: null,
      status_enum: "WAITING" as const,
      vitals: {
        bp: `${formData.bpsys}/${formData.bpdia}`,
        weight: formData.weight,
        temp: formData.temp
      },
      patient: {
        uhid: "pending",
        name: formData.name,
        phone: formData.phone,
        demographics: {}
      },
      _optimistic: true
    };
    
    // 1. Optimistic UI Update instantly
    addOptimisticVisit(newVisit);
    setIsRegistering(false); // Close slide-over immediately
    setFormData({ name: "", phone: "", bpsys: "", bpdia: "", weight: "", temp: "" }); 
    setSearchQuery("");

    // 2. Background Sync
    try {
      const res = await fetch('http://localhost:4000/api/patients/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newVisit.patient.name,
          phone: newVisit.patient.phone,
          vitals: newVisit.vitals
        })
      });

      if (!res.ok) throw new Error("Registration failed");
      
      // Note: Zustand socket handler will pick up the real DB response and replace the optimistic one automatically
    } catch (err) {
      console.error(err);
      // 3. Rollback on Failure
      removeVisit(tempId);
      setIsRegistering(true); // Pop the form back open 
      alert("Failed to register. Please try again."); // Replace with Toast in real app
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectSearchResult = (patient: Patient) => {
    setFormData({ ...formData, name: patient.name, phone: patient.phone });
    setSearchQuery("");
    setIsRegistering(true);
  };

  const handleEditVitals = (visit: Visit) => {
    setFormData({ 
      name: visit.patient?.name || "", 
      phone: visit.patient?.phone || "", 
      bpsys: visit.vitals?.bp?.split('/')[0] || "", 
      bpdia: visit.vitals?.bp?.split('/')[1] || "", 
      weight: visit.vitals?.weight || "", 
      temp: visit.vitals?.temp || "" 
    });
    setIsRegistering(true);
  };

  return (
    <div className="flex flex-col gap-8 h-full">
      {/* Top Action Bar */}
      <div className="flex items-center gap-4 relative z-50">
        <div className="relative flex-1 max-w-xl">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground/40" />
          <input 
            type="text" 
            placeholder="Search patient by Phone Number or Name..." 
            className="w-full h-12 pl-11 pr-4 bg-input/50 border border-border rounded-lg outline-none focus:ring-2 focus:ring-ring transition-all placeholder:text-foreground/40 text-lg"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          
          {/* Search Results Dropdown */}
          <AnimatePresence>
            {searchQuery.length >= 2 && searchResults.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="absolute top-14 left-0 w-full bg-popover border border-border rounded-lg shadow-xl overflow-hidden py-2"
              >
                {searchResults.map((p) => (
                  <button
                    key={p.uhid}
                    onClick={() => handleSelectSearchResult(p)}
                    className="w-full text-left px-4 py-3 hover:bg-foreground/5 flex flex-col gap-1 transition-colors"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-medium">{p.name}</span>
                      <span className="text-xs font-mono text-foreground/50">{p.uhid.split('-')[0]}</span>
                    </div>
                    <span className="text-sm text-foreground/60">{p.phone}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        <button 
          onClick={() => {
            setFormData({ name: "", phone: "", bpsys: "", bpdia: "", weight: "", temp: "" }); 
            setIsRegistering(true);
          }}
          className="h-12 px-6 bg-foreground text-background font-medium rounded-lg hover:bg-foreground/90 transition-colors flex items-center gap-2"
        >
          <UserPlus className="w-5 h-5" />
          Register Patient
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
        {/* Left Column: Triage & Queues */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-medium flex items-center gap-2">
              <Clock className="w-5 h-5 text-status-warning" />
              Active Triage Queue
            </h2>
            <span className="text-sm text-foreground/60">{waitingQueue.length} waiting</span>
          </div>
          
          <div className={`flex-1 rounded-xl border border-border/50 bg-card/50 ${waitingQueue.length === 0 ? 'flex flex-col items-center justify-center text-foreground/40' : 'p-6 flex flex-col gap-4'} min-h-[400px]`}>
            {waitingQueue.length === 0 ? (
              <>
                <p>No patients currently in queue.</p>
                <p className="text-sm mt-1">Search or register a new patient to begin.</p>
              </>
            ) : (
              <AnimatePresence>
                {waitingQueue.map((visit) => (
                  <motion.div
                    key={visit.id}
                    layout
                    onClick={() => handleEditVitals(visit)}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: visit._optimistic ? 0.6 : 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95, x: -20 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="p-4 bg-background border border-border rounded-lg flex items-center justify-between shadow-sm relative overflow-hidden hover:bg-foreground/5 cursor-pointer transition-colors"
                  >
                    {visit._optimistic && (
                      <div className="absolute top-0 left-0 w-1 h-full bg-status-warning/50 animate-pulse" />
                    )}
                    <div className="flex flex-col gap-1">
                      <span className="font-semibold text-lg">{visit.patient?.name}</span>
                      <span className="text-sm text-foreground/60">{visit.patient?.phone}</span>
                    </div>
                    <div className="flex gap-4 text-sm text-foreground/60 bg-foreground/5 px-4 py-2 rounded-md">
                      <span>BP: {visit.vitals?.bp || '-'}</span>
                      <span>Wt: {visit.vitals?.weight ? `${visit.vitals.weight}kg` : '-'}</span>
                      <span>Temp: {visit.vitals?.temp ? `${visit.vitals.temp}°F` : '-'}</span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>

        {/* Right Column: Context/Details (or Registration Slide-over equivalent inside page) */}
        <div className="border border-border/50 bg-card/50 rounded-xl p-6 relative overflow-hidden">
          <AnimatePresence mode="popLayout">
            {isRegistering ? (
              <motion.div 
                key="register"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="flex flex-col h-full"
              >
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-medium">New Registration</h3>
                  <button onClick={() => setIsRegistering(false)} className="text-sm text-foreground/60 hover:text-foreground">Cancel</button>
                </div>
                
                <div className="flex flex-col gap-4 flex-1">
                  <input 
                    type="text" 
                    placeholder="Full Name" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="h-10 px-3 bg-input/50 border border-border rounded-md outline-none focus:border-foreground/50 transition-colors" 
                  />
                  <input 
                    type="tel" 
                    placeholder="Phone Number" 
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="h-10 px-3 bg-input/50 border border-border rounded-md outline-none focus:border-foreground/50 transition-colors" 
                  />
                  
                  <div className="flex gap-4 mt-4">
                    <input 
                      type="number" 
                      placeholder="BP Sys" 
                      value={formData.bpsys}
                      onChange={(e) => setFormData({...formData, bpsys: e.target.value})}
                      className="h-10 px-3 bg-input/50 border border-border rounded-md outline-none focus:border-foreground/50 transition-colors w-full" 
                    />
                    <input 
                      type="number" 
                      placeholder="BP Dia" 
                      value={formData.bpdia}
                      onChange={(e) => setFormData({...formData, bpdia: e.target.value})}
                      className="h-10 px-3 bg-input/50 border border-border rounded-md outline-none focus:border-foreground/50 transition-colors w-full" 
                    />
                  </div>
                  <input 
                    type="number" 
                    placeholder="Weight (kg)" 
                    value={formData.weight}
                    onChange={(e) => setFormData({...formData, weight: e.target.value})}
                    className="h-10 px-3 bg-input/50 border border-border rounded-md outline-none focus:border-foreground/50 transition-colors" 
                  />
                  <input 
                    type="number" 
                    placeholder="Temperature (°F)" 
                    value={formData.temp}
                    onChange={(e) => setFormData({...formData, temp: e.target.value})}
                    className="h-10 px-3 bg-input/50 border border-border rounded-md outline-none focus:border-foreground/50 transition-colors" 
                  />
                </div>
                
                <button 
                  onClick={handleRegister}
                  disabled={isSubmitting}
                  className="w-full h-10 mt-6 bg-status-success text-background font-medium rounded-md hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {isSubmitting ? "Registering..." : "Register & Queue"}
                </button>
              </motion.div>
            ) : (
              <motion.div 
                key="empty"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="h-full flex flex-col items-center justify-center text-center text-foreground/40"
              >
                <UserPlus className="w-12 h-12 mb-4 opacity-20" />
                <p>Select a patient or start a new registration</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
