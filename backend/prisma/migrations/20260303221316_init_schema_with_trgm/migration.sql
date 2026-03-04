-- CreateEnum
CREATE TYPE "Role" AS ENUM ('RECEPTION', 'DOCTOR', 'PHARMACY', 'NURSE');

-- CreateEnum
CREATE TYPE "VisitStatus" AS ENUM ('WAITING', 'TRIAGE', 'IN_CONSULTATION', 'COMPLETED');

-- CreateEnum
CREATE TYPE "PrescriptionStatus" AS ENUM ('PENDING', 'DISPENSED', 'REVOKED');

-- CreateTable
CREATE TABLE "Users" (
    "id" TEXT NOT NULL,
    "role_enum" "Role" NOT NULL,
    "pin_hash" TEXT NOT NULL,

    CONSTRAINT "Users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Patients" (
    "uhid" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "demographics" JSONB,

    CONSTRAINT "Patients_pkey" PRIMARY KEY ("uhid")
);

-- CreateTable
CREATE TABLE "Visits" (
    "id" TEXT NOT NULL,
    "patient_uhid" TEXT NOT NULL,
    "doctor_id" TEXT,
    "status_enum" "VisitStatus" NOT NULL DEFAULT 'WAITING',
    "vitals" JSONB,
    "chief_complaints" TEXT,
    "diagnosis" TEXT,

    CONSTRAINT "Visits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Prescriptions" (
    "id" TEXT NOT NULL,
    "visit_id" TEXT NOT NULL,
    "status_enum" "PrescriptionStatus" NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "Prescriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Prescription_Items" (
    "id" TEXT NOT NULL,
    "prescription_id" TEXT NOT NULL,
    "medication_id" TEXT NOT NULL,
    "prescribed_qty" INTEGER NOT NULL,
    "dosage_instructions" TEXT NOT NULL,

    CONSTRAINT "Prescription_Items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inventory" (
    "medication_id" TEXT NOT NULL,
    "brand_name" TEXT NOT NULL,
    "generic_name" TEXT NOT NULL,
    "current_stock" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Inventory_pkey" PRIMARY KEY ("medication_id")
);

-- CreateTable
CREATE TABLE "Pharmacy_Invoices" (
    "id" TEXT NOT NULL,
    "visit_id" TEXT NOT NULL,
    "total_amount" DECIMAL(65,30) NOT NULL,

    CONSTRAINT "Pharmacy_Invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Audit_Logs" (
    "id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Audit_Logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Patients_phone_key" ON "Patients"("phone");

-- CreateIndex
CREATE INDEX "Visits_patient_uhid_idx" ON "Visits"("patient_uhid");

-- CreateIndex
CREATE INDEX "Visits_doctor_id_idx" ON "Visits"("doctor_id");

-- AddForeignKey
ALTER TABLE "Visits" ADD CONSTRAINT "Visits_patient_uhid_fkey" FOREIGN KEY ("patient_uhid") REFERENCES "Patients"("uhid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Visits" ADD CONSTRAINT "Visits_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prescriptions" ADD CONSTRAINT "Prescriptions_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "Visits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prescription_Items" ADD CONSTRAINT "Prescription_Items_prescription_id_fkey" FOREIGN KEY ("prescription_id") REFERENCES "Prescriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prescription_Items" ADD CONSTRAINT "Prescription_Items_medication_id_fkey" FOREIGN KEY ("medication_id") REFERENCES "Inventory"("medication_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pharmacy_Invoices" ADD CONSTRAINT "Pharmacy_Invoices_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "Visits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Audit_Logs" ADD CONSTRAINT "Audit_Logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
