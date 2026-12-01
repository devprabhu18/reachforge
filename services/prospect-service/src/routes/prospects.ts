import { Router, Request, Response } from 'express';
import prisma from '../db';

const router = Router();

// POST /api/v1/prospects
router.post('/', async (req: Request, res: Response) => {
  const { email, firstName, lastName, company } = req.body as {
    email?: string;
    firstName?: string;
    lastName?: string;
    company?: string;
  };

  if (!email || !firstName || !lastName) {
    res.status(400).json({ success: false, error: 'email, firstName, and lastName are required' });
    return;
  }

  try {
    const prospect = await prisma.prospect.create({
      data: { email, firstName, lastName, company: company ?? '' },
    });
    res.status(201).json({ success: true, data: prospect });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    if (message.includes('Unique constraint')) {
      res.status(409).json({ success: false, error: `A prospect with email ${email} already exists` });
      return;
    }
    res.status(500).json({ success: false, error: message });
  }
});

// GET /api/v1/prospects
router.get('/', async (_req: Request, res: Response) => {
  try {
    const prospects = await prisma.prospect.findMany({ orderBy: { createdAt: 'desc' } });
    res.status(200).json({ success: true, data: prospects });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ success: false, error: message });
  }
});

// GET /api/v1/prospects/:id
router.get('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const prospect = await prisma.prospect.findUnique({ where: { id } });
    if (!prospect) {
      res.status(404).json({ success: false, error: `Prospect ${id} not found` });
      return;
    }
    res.status(200).json({ success: true, data: prospect });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ success: false, error: message });
  }
});

export default router;
