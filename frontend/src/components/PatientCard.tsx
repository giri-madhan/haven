"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Clock, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { Visit } from "../store/queue";

export default function PatientCard({ visit }: { visit: Visit }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: visit.id,
    data: { visit }
  });

  const style = {
    // Translate x/y when dragging
    transform: CSS.Translate.toString(transform),
  };

  const isTriage = visit.status_enum === "TRIAGE" || visit.status_enum === "WAITING";
  const isConsulting = visit.status_enum === "IN_CONSULTATION";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -10 }}
      transition={{ type: "spring", bounce: 0, duration: 0.4 }}
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`
        p-4 rounded-lg border cursor-grab active:cursor-grabbing select-none
        transition-colors duration-200
        ${isDragging ? "opacity-50 ring-2 ring-primary bg-surface shadow-2xl scale-105 z-50" : "bg-surface hover:bg-white/[0.04] border-white/5 shadow-sm"}
        ${isConsulting && !isDragging ? "border-status-info/30 bg-status-info/5" : ""}
      `}
    >
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="text-white font-medium">{visit.patient?.name || "Unknown Patient"}</h3>
          <p className="text-sm text-secondary">{visit.patient?.phone || "No phone"}</p>
        </div>
        <div className="flex items-center space-x-1">
           {isTriage && <Clock className="w-3.5 h-3.5 text-status-warning" />}
           {isConsulting && <span className="flex w-2 h-2 rounded-full bg-status-info animate-pulse" />}
           {visit.status_enum === "COMPLETED" && <CheckCircle2 className="w-3.5 h-3.5 text-status-success" />}
        </div>
      </div>

      <div className="flex gap-2 text-xs">
        <div className="bg-white/5 px-2 py-1 rounded text-secondary">
          BP: {visit.vitals?.bpsys || '--'}/{visit.vitals?.bpdia || '--'}
        </div>
        <div className="bg-white/5 px-2 py-1 rounded text-secondary">
          Wt: {visit.vitals?.weight ? `${visit.vitals.weight}kg` : '--'}
        </div>
        <div className="bg-white/5 px-2 py-1 rounded text-secondary">
          Temp: {visit.vitals?.temp ? `${visit.vitals.temp}°F` : '--'}
        </div>
      </div>
    </motion.div>
  );
}
