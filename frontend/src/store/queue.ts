import { create } from 'zustand';

export type Patient = {
  uhid: string;
  name: string;
  phone: string;
  demographics: Record<string, unknown>;
};

export type Visit = {
  id: string;
  patient_uhid: string;
  doctor_id: string | null;
  status_enum: 'WAITING' | 'TRIAGE' | 'IN_CONSULTATION' | 'COMPLETED' | 'ARCHIVED';
  vitals: Record<string, string>;
  chief_complaints?: string;
  diagnosis?: string;
  patient?: Patient;
  prescriptions?: any[];
  pharmacy_invoices?: any[];
  _optimistic?: boolean; // UI flag
};

interface QueueState {
  waitingQueue: Visit[];
  addOptimisticVisit: (visit: Visit) => void;
  removeVisit: (visitId: string) => void;
  setQueue: (visits: Visit[]) => void;
  handleSocketEvent: (event: { action: string; visit: Visit }) => void;
}

export const useQueueStore = create<QueueState>((set) => ({
  waitingQueue: [],
  addOptimisticVisit: (visit) => set((state) => ({
    waitingQueue: [...state.waitingQueue, visit]
  })),
  removeVisit: (visitId) => set((state) => ({
    waitingQueue: state.waitingQueue.filter(v => v.id !== visitId)
  })),
  setQueue: (visits) => set({ waitingQueue: visits }),
  handleSocketEvent: (event) => set((state) => {
    switch (event.action) {
      case 'NEW_VISIT': {
        const exists = state.waitingQueue.some(v => v.id === event.visit.id);
        if (exists) {
          return {
            waitingQueue: state.waitingQueue.map(v =>
              v.id === event.visit.id ? { ...event.visit, _optimistic: false } : v
            )
          };
        }
        return { waitingQueue: [...state.waitingQueue, event.visit] };
      }

      case 'UPDATE_STATUS': {
        const exists = state.waitingQueue.some(v => v.id === event.visit.id);
        if (exists) {
          return {
            waitingQueue: state.waitingQueue.map(v =>
              v.id === event.visit.id ? { ...event.visit, _optimistic: false } : v
            )
          };
        }
        return state;
      }

      default:
        return state;
    }
  })
}));
