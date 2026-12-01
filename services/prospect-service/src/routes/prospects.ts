import { Router, Request, Response } from 'express';
import prisma from '../db';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const VALID_STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'UNQUALIFIED', 'CONVERTED'] as const;
type ProspectStatus = typeof VALID_STATUSES[number];

function isValidStatus(value: unknown): value is ProspectStatus {
  return typeof value === 'string' && (VALID_STATUSES as readonly string[]).includes(value);
}

// POST /api/v1/prospects
router.post('/', async (req: Request, res: Response) => {
  const { email, firstName, lastName, company, phone, source, status } = req.body as {
    email?: string;
    firstName?: string;
    lastName?: string;
    company?: string;
    phone?: string;
    source?: string;
    status?: unknown;
  };

  if (!email || !firstName || !lastName) {
    res.status(400).json({ success: false, error: 'email, firstName, and lastName are required' });
    return;
  }

  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ success: false, error: 'email is not valid' });
    return;
  }

  if (status !== undefined && !isValidStatus(status)) {
    res.status(400).json({
      success: false,
      error: `status must be one of: ${VALID_STATUSES.join(', ')}`,
    });
    return;
  }

  try {
    const prospect = await prisma.prospect.create({
      data: {
        email,
        firstName,
        lastName,
        company: company ?? '',
        phone: phone ?? null,
        source: source ?? null,
        status: (status as ProspectStatus | undefined) ?? 'NEW',
      },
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

// PATCH /api/v1/prospects/:id
router.patch('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { email, firstName, lastName, company, phone, source, status } = req.body as {
    email?: string;
    firstName?: string;
    lastName?: string;
    company?: string;
    phone?: string;
    source?: string;
    status?: unknown;
  };

  const hasUpdate =
    email !== undefined ||
    firstName !== undefined ||
    lastName !== undefined ||
    company !== undefined ||
    phone !== undefined ||
    source !== undefined ||
    status !== undefined;

  if (!hasUpdate) {
    res.status(400).json({
      success: false,
      error: 'At least one field must be provided to update',
    });
    return;
  }

  if (email !== undefined && !EMAIL_RE.test(email)) {
    res.status(400).json({ success: false, error: 'email is not valid' });
    return;
  }

  if (status !== undefined && !isValidStatus(status)) {
    res.status(400).json({
      success: false,
      error: `status must be one of: ${VALID_STATUSES.join(', ')}`,
    });
    return;
  }

  try {
    const existing = await prisma.prospect.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, error: `Prospect ${id} not found` });
      return;
    }

    const updated = await prisma.prospect.update({
      where: { id },
      data: {
        ...(email !== undefined && { email }),
        ...(firstName !== undefined && { firstName }),
        ...(lastName !== undefined && { lastName }),
        ...(company !== undefined && { company }),
        ...(phone !== undefined && { phone }),
        ...(source !== undefined && { source }),
        ...(status !== undefined && { status: status as ProspectStatus }),
      },
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    if (message.includes('Unique constraint')) {
      res.status(409).json({ success: false, error: `A prospect with email ${email} already exists` });
      return;
    }
    res.status(500).json({ success: false, error: message });
  }
});

export default router;
