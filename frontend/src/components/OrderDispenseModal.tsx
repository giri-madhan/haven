"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, PackageCheck, AlertCircle } from "lucide-react";
import { Visit } from "@/store/queue";

interface PrescriptionDetail {
  id: string;
  medication_id: string;
  prescribed_qty: number;
  dosage_instructions: string;
  medication: {
    brand_name: string;
    generic_name: string;
    current_stock: number;
  };
}

interface OrderDispenseModalProps {
  visit: Visit | null;
  isOpen: boolean;
  onClose: () => void;
  onDispense: (visitId: string) => Promise<void>;
}

export default function OrderDispenseModal({ visit, isOpen, onClose, onDispense }: OrderDispenseModalProps) {
  const [items, setItems] = useState<PrescriptionDetail[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDispensing, setIsDispensing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && visit) {
      loadPrescriptions();
    } else {
      setItems([]);
      setError(null);
    }
  }, [isOpen, visit]);

  const loadPrescriptions = async () => {
    if (!visit) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`http://localhost:4000/api/inventory/prescriptions/${visit.id}`);
      if (!res.ok) throw new Error("Failed to fetch prescriptions");
      const data = await res.json();
      setItems(data);
    } catch (err) {
      if (err instanceof Error) setError(err.message);
      else setError("An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDispense = async () => {
    if (!visit) return;
    setIsDispensing(true);
    setError(null);
    try {
      // We will create this backend endpoint next
      const res = await fetch(`http://localhost:4000/api/inventory/dispense/${visit.id}`, {
        method: "POST",
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to dispense");
      }
      await onDispense(visit.id);
      onClose();
    } catch (err) {
      if (err instanceof Error) setError(err.message);
      else setError("Dispense failed");
    } finally {
      setIsDispensing(false);
    }
  };

  const hasInsufficientStock = items.some(item => item.prescribed_qty > item.medication.current_stock);

  return (
    <AnimatePresence>
      {isOpen && visit && (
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
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <div>
                <h2 className="text-xl font-semibold text-white">View</h2>
                <p className="text-sm text-secondary mt-1">
                  Patient: <span className="text-white font-medium">{visit.patient?.name}</span> ({visit.patient?.phone})
                </p>
              </div>
              <button 
                onClick={onClose}
                className="p-2 text-secondary hover:text-white hover:bg-white/5 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto flex-1">
              {error && (
                <div className="mb-6 bg-status-critical/10 border border-status-critical/20 p-4 rounded-lg flex items-start space-x-3">
                  <AlertCircle className="w-5 h-5 text-status-critical shrink-0 mt-0.5" />
                  <p className="text-sm text-status-critical/90">{error}</p>
                </div>
              )}

              {isLoading ? (
                <div className="flex justify-center py-12">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : items.length === 0 ? (
                <div className="text-center py-12 text-secondary">
                  No prescriptions found for this visit.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-12 gap-4 pb-2 border-b border-white/5 text-xs font-semibold text-secondary uppercase tracking-wider">
                    <div className="col-span-6">Medication</div>
                    <div className="col-span-2 text-center">Dosage</div>
                    <div className="col-span-2 text-center">Req Qty</div>
                    <div className="col-span-2 text-right">In Stock</div>
                  </div>

                  {items.map(item => {
                    const isShort = item.prescribed_qty > item.medication.current_stock;
                    return (
                      <div key={item.id} className="grid grid-cols-12 gap-4 items-center bg-white/[0.02] p-3 rounded-lg border border-white/5">
                        <div className="col-span-6">
                          <p className="text-sm font-medium text-white">{item.medication.brand_name}</p>
                          <p className="text-xs text-secondary">{item.medication.generic_name}</p>
                        </div>
                        <div className="col-span-2 text-center text-sm text-white">
                          {item.dosage_instructions}
                        </div>
                        <div className="col-span-2 text-center text-sm font-medium text-white">
                          {item.prescribed_qty}
                        </div>
                        <div className={`col-span-2 text-right text-sm font-medium ${isShort ? 'text-status-critical' : 'text-status-success'}`}>
                          {item.medication.current_stock}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-white/10 bg-black/20 flex justify-end space-x-3">
              <button
                onClick={onClose}
                className="px-5 py-2.5 text-sm font-medium text-white hover:bg-white/5 rounded-lg transition-colors"
                disabled={isDispensing}
              >
                Cancel
              </button>
              <button
                onClick={handleDispense}
                disabled={isLoading || isDispensing || items.length === 0 || hasInsufficientStock}
                className="px-5 py-2.5 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDispensing ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <PackageCheck className="w-4 h-4" />
                )}
                <span>{isDispensing ? "Dispensing..." : "Dispense & Complete"}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
