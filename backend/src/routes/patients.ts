import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
// Provide a global prisma instance in a real app, instantiate here for MVP specs
const prisma = new PrismaClient();

// GET /api/patients/search?q=123
router.get('/search', async (req: Request, res: Response) => {
    try {
        const { q } = req.query;
        if (!q || typeof q !== 'string' || q.length < 2) {
            return res.json([]);
        }

        // Use raw query for trigram search on name, or standard search on phone
        // We assume pg_trgm extension is installed. 
        // Phone uses standard LIKE for prefix matching, Name uses trigram similarity
        const results = await prisma.$queryRaw`
      SELECT uhid, name, phone, demographics 
      FROM "Patients" 
      WHERE phone LIKE ${q + '%'} OR "name" % ${q}
      ORDER BY similarity("name", ${q}) DESC, phone ASC
      LIMIT 10;
    `;

        res.json(results);
    } catch (error) {
        console.error('[Search Error]', error);
        res.status(500).json({ error: 'Search failed' });
    }
});

// GET /api/patients/queue
router.get('/queue', async (req: Request, res: Response) => {
    try {
        const activeVisits = await prisma.visits.findMany({
            where: {
                status_enum: {
                    in: ['WAITING', 'TRIAGE', 'IN_CONSULTATION', 'COMPLETED']
                }
            },
            include: {
                patient: true,
                prescriptions: {
                    include: {
                        items: {
                            include: { medication: true }
                        }
                    }
                },
                pharmacy_invoices: true
            },
            orderBy: {
                created_at: 'asc'
            }
        });
        res.json(activeVisits);
    } catch (error) {
        console.error('[Fetch Queue Error]', error);
        res.status(500).json({ error: 'Failed to fetch queue' });
    }
});

// POST /api/patients/register
router.post('/register', async (req: Request, res: Response) => {
    try {
        const { phone, name, demographics, vitals } = req.body;

        if (!phone || !name) {
            return res.status(400).json({ error: 'Phone and Name are required' });
        }

        // Use transaction: Create Patient (or fail if exists), then Create Visit in WAITING queue
        const visit = await prisma.$transaction(async (tx) => {
            // 1. Create Patient (or find if returning patient being re-queued)
            const patient = await tx.patients.upsert({
                where: { phone },
                update: { name, demographics },
                create: { phone, name, demographics }
            });

            // 2. Create Visit
            const newVisit = await tx.visits.create({
                data: {
                    patient_uhid: patient.uhid,
                    status_enum: 'WAITING',
                    vitals: vitals || {}
                },
                include: {
                    patient: true
                }
            });

            return newVisit;
        });

        // Broadcast to doctors
        const io = (global as any).io;
        if (io) {
            io.emit('queue_update', { action: 'NEW_PATIENT', visit });
        }

        res.status(201).json(visit);
    } catch (error: any) {
        console.error('[Registration Error]', error);
        if (error.code === 'P2002') {
            return res.status(409).json({ error: 'Phone number already registered to a different configuration' });
        }
        res.status(500).json({ error: 'Failed to queue patient' });
    }
});

// PATCH /api/patients/:id/status
router.patch('/:id/status', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { status_enum } = req.body;

        const updatedVisit = await prisma.visits.update({
            where: { id: id as string },
            data: { status_enum },
            include: {
                patient: true
            }
        });

        // Broadcast the update so all doctors see the patient move lanes
        const io = (global as any).io;
        if (io) {
            io.emit('queue_update', {
                action: 'UPDATE_STATUS',
                visit: updatedVisit
            });
        }

        res.json(updatedVisit);

    } catch (error) {
        console.error('[Update Status Error]', error);
        res.status(500).json({ error: 'Failed to update patient status' });
    }
});

// PATCH /api/patients/:id/emr
router.patch('/:id/emr', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { status_enum, chief_complaints, diagnosis, prescriptions } = req.body;

        const updatedVisit = await prisma.$transaction(async (tx) => {
            // 1. Update the base Visit record
            const visit = await tx.visits.update({
                where: { id: id as string },
                data: {
                    status_enum,
                    chief_complaints: Array.isArray(chief_complaints) ? JSON.stringify(chief_complaints) : chief_complaints,
                    diagnosis
                },
                include: { patient: true }
            });

            // 2. Create Prescriptions if any
            if (prescriptions && prescriptions.length > 0) {
                const newRx = await tx.prescriptions.create({
                    data: {
                        visit_id: visit.id,
                        status_enum: "PENDING"
                    }
                });

                // 3. Create Prescription Items
                await tx.prescription_Items.createMany({
                    data: prescriptions.map((p: any) => ({
                        prescription_id: newRx.id,
                        medication_id: p.inventory_id,
                        prescribed_qty: p.prescribed_qty,
                        dosage_instructions: p.dosage
                    }))
                });
            }

            return await tx.visits.findUnique({
                where: { id: id as string },
                include: {
                    patient: true,
                    prescriptions: {
                        include: {
                            items: { include: { medication: true } }
                        }
                    }
                }
            });
        });

        const io = (global as any).io;
        if (io) {
            io.emit('queue_update', {
                action: 'UPDATE_STATUS', // Using same event since it inherently updates the whole object
                visit: updatedVisit
            });
        }

        res.json(updatedVisit);

    } catch (error) {
        console.error('[Update EMR Error]', error);
        res.status(500).json({ error: 'Failed to save EMR', details: error instanceof Error ? error.message : String(error) });
    }
});

// GET /api/patients/history
router.get('/history', async (req: Request, res: Response) => {
    try {
        const archivedVisits = await prisma.visits.findMany({
            where: {
                status_enum: 'ARCHIVED'
            },
            include: {
                patient: true,
                prescriptions: {
                    include: {
                        items: { include: { medication: true } }
                    }
                },
                pharmacy_invoices: true
            },
            orderBy: {
                created_at: 'desc'
            },
            take: 100
        });
        res.json(archivedVisits);
    } catch (error) {
        console.error('[Fetch History Error]', error);
        res.status(500).json({ error: 'Failed to fetch history' });
    }
});

export default router;
