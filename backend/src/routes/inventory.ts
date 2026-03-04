import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/inventory/search?q=medName
router.get('/search', async (req: Request, res: Response) => {
    try {
        const query = req.query.q as string;
        let items;
        if (!query || query.length < 2) {
            // Return top 50 items for generic dashboard
            items = await prisma.$queryRaw`
                SELECT medication_id, brand_name, generic_name, current_stock
                FROM "Inventory"
                ORDER BY current_stock ASC
                LIMIT 50;
            `;
        } else {
            // Fuzzy search on item_name using pg_trgm similarity or simple contains
            items = await prisma.$queryRaw`
                SELECT medication_id, brand_name, generic_name, current_stock
                FROM "Inventory"
                WHERE brand_name ILIKE ${'%' + query + '%'} OR generic_name ILIKE ${'%' + query + '%'}
                ORDER BY current_stock DESC
                LIMIT 10;
            `;
        }

        res.json(items);
    } catch (error) {
        console.error('[Inventory Search Error]', error);
        res.status(500).json({ error: 'Failed to search inventory' });
    }
});

// GET /api/inventory/prescriptions/:visitId
router.get('/prescriptions/:visitId', async (req: Request, res: Response) => {
    try {
        const visitId = req.params.visitId as string;

        const prescriptions = await prisma.prescriptions.findFirst({
            where: { visit_id: visitId },
            include: {
                items: {
                    include: {
                        medication: true // Joins the Inventory table to get stock & names
                    }
                }
            }
        });

        if (!prescriptions) {
            return res.json([]);
        }

        res.json(prescriptions.items);
    } catch (error) {
        console.error('[Fetch Prescriptions Error]', error);
        res.status(500).json({ error: 'Failed to fetch prescriptions' });
    }
});

// POST /api/inventory/dispense/:visitId
router.post('/dispense/:visitId', async (req: Request, res: Response) => {
    try {
        const visitId = req.params.visitId as string;

        // 1. Fetch prescription to verify status
        const prescription = await prisma.prescriptions.findFirst({
            where: { visit_id: visitId, status_enum: 'PENDING' },
            include: {
                items: {
                    include: { medication: true }
                }
            }
        });

        if (!prescription) {
            return res.status(404).json({ error: 'No pending prescriptions found for this visit.' });
        }

        // 2. Validate all stock levels (Pessimistic check before transaction)
        for (const item of prescription.items) {
            if (item.prescribed_qty > item.medication.current_stock) {
                return res.status(400).json({
                    error: `Insufficient stock for ${item.medication.brand_name}. Have ${item.medication.current_stock}, need ${item.prescribed_qty}`
                });
            }
        }

        // 3. Execute Dispense Transaction
        const updatedVisit = await prisma.$transaction(async (tx) => {
            // A. Deduct Inventory
            for (const item of prescription.items) {
                await tx.inventory.update({
                    where: { medication_id: item.medication_id },
                    data: { current_stock: { decrement: item.prescribed_qty } }
                });
            }

            // B. Update Prescription Status
            await tx.prescriptions.update({
                where: { id: prescription.id },
                data: { status_enum: 'DISPENSED' }
            });

            // C. Create Pharmacy Invoice
            const totalAmount = prescription.items.reduce((sum, item) => sum + (item.prescribed_qty * 10), 0);

            await tx.pharmacy_Invoices.create({
                data: {
                    visit_id: visitId,
                    total_amount: totalAmount
                }
            });

            return await tx.visits.findUnique({
                where: { id: visitId },
                include: { patient: true, prescriptions: true, pharmacy_invoices: true }
            });
        });

        const io = (global as any).io;
        if (io && updatedVisit) {
            io.emit('queue_update', {
                action: 'UPDATE_STATUS',
                visit: updatedVisit
            });
        }

        res.json({ success: true, message: 'Prescription dispensed successfully', visit: updatedVisit });

    } catch (error) {
        console.error('[Dispense Error]', error);
        res.status(500).json({ error: 'Failed to dispense prescription' });
    }
});

// POST /api/inventory/undo/:visitId
router.post('/undo/:visitId', async (req: Request, res: Response) => {
    try {
        const visitId = req.params.visitId as string;

        // 1. Fetch prescription to verify status
        const prescription = await prisma.prescriptions.findFirst({
            where: { visit_id: visitId, status_enum: 'DISPENSED' },
            include: {
                items: {
                    include: { medication: true }
                }
            }
        });

        if (!prescription) {
            return res.status(404).json({ error: 'No dispensed prescriptions found for this visit to undo.' });
        }

        // 2. Execute Undo Transaction
        const updatedVisit = await prisma.$transaction(async (tx) => {
            // A. Add Inventory Back
            for (const item of prescription.items) {
                await tx.inventory.update({
                    where: { medication_id: item.medication_id },
                    data: { current_stock: { increment: item.prescribed_qty } }
                });
            }

            // B. Revert Prescription Status
            await tx.prescriptions.update({
                where: { id: prescription.id },
                data: { status_enum: 'PENDING' }
            });

            // C. Delete the associated Pharmacy Invoice
            await tx.pharmacy_Invoices.deleteMany({
                where: { visit_id: visitId }
            });

            // D. Log the Audit action
            // NOTE: You need a system user in DB for '00000000-0000-0000-0000-000000000000' foreign key to work
            // Since we don't have auth context yet, we skip AuditLog creation for MVP to avoid FK constraints crashing it.
            // If we add Auth MVP later, we will inject req.user.id here.

            return await tx.visits.findUnique({
                where: { id: visitId },
                include: { patient: true, prescriptions: true }
            });
        });

        // 3. Emit update so queue refreshes back to PENDING logic
        const io = (global as any).io;
        if (io && updatedVisit) {
            io.emit('queue_update', {
                action: 'UPDATE_STATUS',
                visit: updatedVisit
            });
        }

        res.json({ success: true, message: 'Prescription dispense undone successfully', visit: updatedVisit });

    } catch (error) {
        console.error('[Undo Dispense Error]', error);
        res.status(500).json({ error: 'Failed to undo prescription dispense' });
    }
});

export default router;
