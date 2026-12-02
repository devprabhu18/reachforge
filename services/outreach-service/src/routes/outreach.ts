import { Router, Request, Response } from 'express';
import prisma from '../db';

const router = Router();

const VALID_STATUSES = ['PENDING', 'PROCESSING', 'SENT', 'FAILED'] as const;
type OutreachStatus = typeof VALID_STATUSES[number];

function isValidStatus(value: unknown): value is OutreachStatus {
  return typeof value === 'string' && (VALID_STATUSES as readonly string[]).includes(value);
}

// GET /api/v1/outreach
router.get('/', async (req: Request, res: Response) => {
  const { campaignId, status } = req.query;

  if (status !== undefined && !isValidStatus(status)) {
    res.status(400).json({
      success: false,
      error: `status must be one of: ${VALID_STATUSES.join(', ')}`,
    });
    return;
  }

  try {
    const outreaches = await prisma.outreach.findMany({
      where: {
        ...(campaignId ? { campaignId: String(campaignId) } : {}),
        ...(status ? { status: status as OutreachStatus } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
    res.status(200).json({ success: true, data: outreaches });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ success: false, error: message });
  }
});

// GET /api/v1/outreach/:id
router.get('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const outreach = await prisma.outreach.findUnique({ where: { id } });
    if (!outreach) {
      res.status(404).json({ success: false, error: `Outreach ${id} not found` });
      return;
    }
    res.status(200).json({ success: true, data: outreach });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ success: false, error: message });
  }
});

export default router;
