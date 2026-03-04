import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const router = Router();
const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_hms_key_for_mvp';

// POST /api/auth/pin-login (Glass Keypad mechanic)
router.post('/pin-login', async (req: Request, res: Response): Promise<void> => {
    try {
        const { pin } = req.body;

        if (!pin || typeof pin !== 'string') {
            res.status(400).json({ error: 'PIN is required' });
            return;
        }

        // Find user by PIN. In production, PINs should be hashed. 
        // For MVP, if pin_hash strictly holds the plaintext PIN for speed of demo, we match directly.
        const user = await prisma.users.findFirst({
            where: { pin_hash: pin }
        });

        if (!user) {
            res.status(401).json({ error: 'Invalid PIN' });
            return;
        }

        // Rapid token generation
        const token = jwt.sign(
            { userId: user.id, role: user.role_enum },
            JWT_SECRET,
            { expiresIn: '12h' } // Short-lived token for session
        );

        res.json({
            token,
            user: {
                id: user.id,
                role: user.role_enum
            }
        });
    } catch (error) {
        console.error('[Auth Error]', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
