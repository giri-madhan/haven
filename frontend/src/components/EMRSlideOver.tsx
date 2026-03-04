"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Activity, User, FileText, Stethoscope } from "lucide-react";
import { Visit } from "../store/queue";
import RxBuilder, { PrescriptionItem } from "./RxBuilder";

interface EMRSlideOverProps {
  visit: Visit | null;
  isOpen: boolean;
  onClose: () => void;
  onComplete: (emrData: { chief_complaints: string[]; diagnosis: string; prescriptions: PrescriptionItem[] }) => void;
}

export default function EMRSlideOver({ visit, isOpen, onClose, onComplete }: EMRSlideOverProps) {
  const [complaints, setComplaints] = useState(visit?.chief_complaints || "");
  const [diagnosis, setDiagnosis] = useState(visit?.diagnosis || "");
  const [prescriptions, setPrescriptions] = useState<PrescriptionItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync state when visit changes
  // We use key on the component to force re-render, so simple state initialization is fine.

  if (!visit) return null;

  const handleComplete = async () => {
    setIsSubmitting(true);
    await onComplete({
      chief_complaints: complaints ? complaints.split(',').map(s => s.trim()) : [],
      diagnosis: diagnosis,
      prescriptions: prescriptions
    });
    setIsSubmitting(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40"
          />

          {/* Slide-over panel */}
          <motion.div
            initial={{ x: "100%", boxShadow: "-30px 0 50px rgba(0,0,0,0)" }}
            animate={{ x: 0, boxShadow: "-30px 0 50px rgba(0,0,0,0.5)" }}
            exit={{ x: "100%", boxShadow: "-30px 0 50px rgba(0,0,0,0)" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 right-0 w-full max-w-2xl bg-surface-elevated border-l border-white/10 z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/5 bg-white/[0.02]">
              <div>
                <h2 className="text-xl font-semibold text-white">{visit.patient?.name}</h2>
                <div className="flex items-center space-x-2 text-sm text-secondary mt-1">
                  <User className="w-4 h-4" />
                  <span>{visit.patient?.phone}</span>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-secondary" />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              
              {/* Vitals Section */}
              <section className="space-y-3">
                <div className="flex items-center space-x-2 text-white">
                  <Activity className="w-4 h-4 text-status-warning" />
                  <h3 className="font-medium">Triage Vitals</h3>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-surface p-3 rounded-lg border border-white/5">
                    <p className="text-xs text-secondary mb-1">Blood Pressure</p>
                    <p className="font-medium text-white">{visit.vitals?.bpsys || '--'}/{visit.vitals?.bpdia || '--'}</p>
                  </div>
                  <div className="bg-surface p-3 rounded-lg border border-white/5">
                    <p className="text-xs text-secondary mb-1">Weight</p>
                    <p className="font-medium text-white">{visit.vitals?.weight ? `${visit.vitals.weight} kg` : '--'}</p>
                  </div>
                  <div className="bg-surface p-3 rounded-lg border border-white/5">
                    <p className="text-xs text-secondary mb-1">Temperature</p>
                    <p className="font-medium text-white">{visit.vitals?.temp ? `${visit.vitals.temp} °F` : '--'}</p>
                  </div>
                </div>
              </section>

              {/* Consultation Notes */}
              <section className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center space-x-2 text-white">
                    <FileText className="w-4 h-4 text-status-info" />
                    <label className="font-medium text-sm">Chief Complaints</label>
                  </div>
                  <textarea 
                    value={complaints}
                    onChange={(e) => setComplaints(e.target.value)}
                    placeholder="e.g. Patient presents with high fever and body ache for 3 days..."
                    className="w-full h-24 bg-surface border border-white/10 rounded-lg p-3 text-white placeholder-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center space-x-2 text-white">
                    <Stethoscope className="w-4 h-4 text-status-success" />
                    <label className="font-medium text-sm">Diagnosis</label>
                  </div>
                  <input 
                    type="text"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="e.g. Viral Fever"
                    className="w-full h-10 bg-surface border border-white/10 rounded-lg px-3 text-white placeholder-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </section>

              {/* e-Prescription Placeholder (Next Sub-task) */}
              <section className="space-y-3 pb-8">
                <div className="flex items-center justify-between text-white border-b border-white/10 pb-2">
                  <h3 className="font-medium">e-Prescription</h3>
                  <span className="text-xs px-2 py-1 bg-white/5 rounded text-secondary">Search & Add</span>
                </div>
                <RxBuilder prescriptions={prescriptions} onChange={setPrescriptions} />
              </section>

            </div>

            {/* Footer Actions */}
            <div className="p-6 border-t border-white/5 bg-white/[0.02] flex justify-end space-x-3">
              <button 
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-white bg-surface border border-white/10 rounded-lg hover:bg-white/5 transition-colors"
              >
                Save Draft & Close
              </button>
              <button 
                onClick={handleComplete}
                disabled={isSubmitting}
                className="px-6 py-2 text-sm font-medium text-background bg-status-success rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {isSubmitting ? "Completing..." : "Complete Consultation"}
              </button>
            </div>

          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
