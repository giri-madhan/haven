# HMS MVP Database Schema

The relational schema relies on PostgreSQL to maintain ACID compliance for inventory and real-time operations.

## Enums
- **Role:** `RECEPTION`, `DOCTOR`, `PHARMACY`, `NURSE`
- **VisitStatus:** `WAITING`, `TRIAGE`, `IN_CONSULTATION`, `COMPLETED`
- **PrescriptionStatus:** `PENDING`, `DISPENSED`, `REVOKED`

## Tables

### `Users`
- `id` (UUID, PK)
- `role_enum` (Enum)
- `pin_hash` (String) - Represents the 4-digit PIN for the Glass Keypad unlock.

### `Patients`
- `uhid` (String, PK) - Unique Health Identification.
- `phone` (String, Indexed) - For quick search.
- `name` (String, Trigram Indexed)
- `demographics` (JSONB) - Age, Gender, etc.

### `Visits`
- `id` (UUID, PK)
- `patient_uhid` (FK -> Patients)
- `doctor_id` (FK -> Users)
- `status_enum` (Enum)
- `vitals` (JSONB) - BP, Weight, Temp.
- `chief_complaints` (String)
- `diagnosis` (String)

### `Prescriptions`
- `id` (UUID, PK)
- `visit_id` (FK -> Visits)
- `status_enum` (Enum)

### `Prescription_Items`
- `id` (UUID, PK)
- `prescription_id` (FK -> Prescriptions)
- `medication_id` (FK -> Inventory)
- `prescribed_qty` (Int)
- `dosage_instructions` (String)

### `Inventory`
- `medication_id` (UUID, PK)
- `brand_name` (String, Trigram Indexed)
- `generic_name` (String)
- `current_stock` (Int) - Includes `CHECK (current_stock >= 0)` constraint.

### `Pharmacy_Invoices`
- `id` (UUID, PK)
- `visit_id` (FK -> Visits)
- `total_amount` (Decimal)

### `Audit_Logs`
- `id` (UUID, PK)
- `action` (String) - e.g., "REFUND", "DISPENSE", "MANUAL_ADJUST"
- `payload` (JSONB) - Previous qty, new qty, etc.
- `user_id` (FK -> Users)
- `created_at` (Timestamp)