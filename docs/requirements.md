# HMS MVP Requirements

## 1. Receptionist Module (The Command Center)
- **Role:** Nurse/Receptionist
- **Core Features:**
  - Patient Search (by Phone Number or Name).
  - Optimistic Patient Registration: Instant UI feedback before server confirmation.
  - Vitals Capture: Input BP, Weight, Temp during registration.
  - Queue Management: Send patient to Doctor's queue. Ability to manually re-order the queue for emergency triage.

## 2. Doctor Module (The Clinical Workspace)
- **Role:** Doctor
- **Core Features:**
  - Contextual EMR Slide-Over: View Patient's Name, Vitals, and Allergies locked to a sticky header while scrolling past visit history.
  - Smart E-Prescription Builder: Autocomplete with real-time stock levels. Allows prescribing Out-of-Stock items for external purchase.
  - "Undo/Revoke" Window: Allows the doctor to cancel a prescription if the pharmacy hasn't started dispensing yet.
  - Kanban Queue: Drag and drop cards to update status (WAITING -> IN_CONSULTATION). Explicit action required to avoid accidents.

## 3. Pharmacist Module (Fulfillment & Inventory)
- **Role:** Pharmacist
- **Core Features:**
  - Live Sync Alert System: Flashing rows and toast notifications if a doctor updates a pending prescription.
  - Progressive Disclosure Partial Fulfillment: Defaults to full fulfillment. Can expand to adjust dispensed quantity (partial fulfillment forfeits the remaining quantity).
  - Concurrency Control: Prevents two pharmacists from selling the same physical box.
  - Complete "Undo/Refund" Flow: Ability to return medication and update the stock seamlessly.
  - Manual Inventory Manager: Interface to manually update, edit, and add new stock quantities for medications.