"use client";

import { useEffect, useState } from "react";
import { DndContext, DragEndEvent, DragStartEvent, DragOverlay, closestCenter, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { Activity, Clock, CheckCircle2 } from "lucide-react";
import { useQueueStore, Visit } from "../../store/queue";
import PatientCard from "../../components/PatientCard";
import DroppableColumn from "../../components/DroppableColumn";
import EMRSlideOver from "@/components/EMRSlideOver";
import { PrescriptionItem } from "@/components/RxBuilder";

export default function DoctorDashboard() {
  const [isMounted, setIsMounted] = useState(false);
  const [currentTime, setCurrentTime] = useState("");
  const { waitingQueue, setQueue } = useQueueStore();
  const [activeDragVisit, setActiveDragVisit] = useState<Visit | null>(null);
  const [selectedEMRVisit, setSelectedEMRVisit] = useState<Visit | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  useEffect(() => {
    setIsMounted(true);
    setCurrentTime(new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }));
    const interval = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }));
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  // Filter queues
  const triageVisits = waitingQueue.filter((v: Visit) => v.status_enum === "WAITING" || v.status_enum === "TRIAGE");
  const consultingVisits = waitingQueue.filter((v: Visit) => v.status_enum === "IN_CONSULTATION");
  const completedVisits = waitingQueue.filter((v: Visit) => v.status_enum === "COMPLETED");

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const visit = waitingQueue.find((v: Visit) => v.id === active.id);
    if (visit) setActiveDragVisit(visit);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveDragVisit(null);
    const { active, over } = event;

    if (!over) return; // Dropped outside a column

    const visitId = active.id as string;
    const newStatus = over.id as "WAITING" | "IN_CONSULTATION" | "COMPLETED";

    const visit = waitingQueue.find((v: Visit) => v.id === visitId);
    if (!visit || visit.status_enum === newStatus) return; // No change

    // Optimistic UI Update locally
    const updatedQueue = waitingQueue.map((v: Visit) => 
      v.id === visitId ? { ...v, status_enum: newStatus, _optimistic: true } : v
    );
    setQueue(updatedQueue);

    // Persist to Postgres (we'll implement this endpoint next)
    try {
      const res = await fetch(`http://localhost:4000/api/patients/${visitId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status_enum: newStatus })
      });

      if (!res.ok) throw new Error("Failed to update status");
      // Socket.io is the source of truth
    } catch (err) {
      console.error(err);
    }
  };

  const handleEMRComplete = async (visitId: string, emrData: { chief_complaints: string[]; diagnosis: string; prescriptions: PrescriptionItem[] }) => {
    // Optimistic UI Update locally
    const updatedQueue = waitingQueue.map((v: Visit) => 
      v.id === visitId ? { ...v, status_enum: "COMPLETED" as const, _optimistic: true, chief_complaints: emrData.chief_complaints.join(", "), diagnosis: emrData.diagnosis } : v
    );
    setQueue(updatedQueue);
    setSelectedEMRVisit(null);

    // Persist to Postgres
    try {
      const res = await fetch(`http://localhost:4000/api/patients/${visitId}/emr`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...emrData, status_enum: "COMPLETED" })
      });

      if (!res.ok) throw new Error("Failed to save EMR");
    } catch (err) {
      console.error(err);
    }
  };

  if (!isMounted) return null;

  return (
    <>
      <DndContext 
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
      <div className="flex flex-col h-full space-y-6">
        <header className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white mb-1">
              Clinical Workspace
            </h1>
            <p className="text-secondary text-sm">
              Dr. Smith • General Medicine
            </p>
          </div>
          <div className="text-secondary text-sm font-medium tracking-wide">
            {currentTime}
          </div>
        </header>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-6 min-h-0">
          
          {/* Waiting Column */}
          <section className="flex flex-col rounded-xl bg-surface-elevated border border-white/5 overflow-hidden">
            <header className="p-4 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-status-warning" />
                <h2 className="text-sm font-medium text-white">Triage / Waiting</h2>
              </div>
              <span className="bg-white/5 px-2 py-0.5 rounded-full text-xs font-medium text-secondary">
                {triageVisits.length}
              </span>
            </header>
            <DroppableColumn id="WAITING">
              {triageVisits.length === 0 && (
                <p className="text-sm text-secondary/50 text-center mt-10">No patients waiting.</p>
              )}
              {triageVisits.map((visit: Visit) => (
                <PatientCard key={visit.id} visit={visit} />
              ))}
            </DroppableColumn>
          </section>

          {/* Consulting Column */}
          <section className="flex flex-col rounded-xl bg-surface-elevated border border-white/5 overflow-hidden ring-1 ring-status-info/20 shadow-[0_0_30px_rgba(59,130,246,0.05)]">
            <header className="p-4 border-b border-white/5 flex items-center justify-between bg-status-info/5">
              <div className="flex items-center space-x-2">
                <Activity className="w-4 h-4 text-status-info" />
                <h2 className="text-sm font-medium text-white">In Consultation</h2>
              </div>
              <span className="bg-status-info/20 px-2 py-0.5 rounded-full text-xs font-medium text-status-info">
                {consultingVisits.length}
              </span>
            </header>
            <DroppableColumn id="IN_CONSULTATION">
              {consultingVisits.length === 0 && (
                 <p className="text-sm text-secondary/50 text-center mt-10">Ready for next patient.</p>
              )}
              {consultingVisits.map((visit: Visit) => (
                <div key={visit.id} onClick={() => setSelectedEMRVisit(visit)}>
                  <PatientCard visit={visit} />
                </div>
              ))}
            </DroppableColumn>
          </section>

          {/* Completed Column */}
          <section className="flex flex-col rounded-xl bg-surface-elevated border border-white/5 overflow-hidden">
            <header className="p-4 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-status-success" />
                <h2 className="text-sm font-medium text-white">Completed</h2>
              </div>
              <span className="bg-white/5 px-2 py-0.5 rounded-full text-xs font-medium text-secondary">
                {completedVisits.length}
              </span>
            </header>
            <DroppableColumn id="COMPLETED">
              {completedVisits.length === 0 && (
                <p className="text-sm text-secondary/50 text-center mt-10">No completed visits yet.</p>
              )}
              {completedVisits.map((visit: Visit) => (
                <PatientCard key={visit.id} visit={visit} />
              ))}
            </DroppableColumn>
          </section>

        </div>
      </div>
      
      {/* Drag Overlay (Visual feedback while dragging) */}
      <DragOverlay>
        {activeDragVisit ? <PatientCard visit={activeDragVisit} /> : null}
        </DragOverlay>
      </DndContext>

      <EMRSlideOver 
        key={selectedEMRVisit?.id}
        visit={selectedEMRVisit} 
        isOpen={!!selectedEMRVisit} 
        onClose={() => setSelectedEMRVisit(null)}
          onComplete={data => {
            if (selectedEMRVisit) {
              handleEMRComplete(selectedEMRVisit.id, {
                chief_complaints: data.chief_complaints,
                diagnosis: data.diagnosis,
                prescriptions: data.prescriptions
              });
            }
          }}
        />
    </>
  );
}
