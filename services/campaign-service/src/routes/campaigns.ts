import { Router, Request, Response } from 'express';
import prisma from '../db';
import { renderTemplate, getBreakerStats } from '../grpc/templateClient';

const router = Router();

// POST /api/v1/campaigns
router.post('/', async (req: Request, res: Response) => {
  const { name, templateId } = req.body as { name?: string; templateId?: string };

  if (!name || !templateId) {
    res.status(400).json({ success: false, error: 'name and templateId are required' });
    return;
  }

  try {
    const campaign = await prisma.campaign.create({
      data: { name, templateId, status: 'DRAFT' },
    });
    res.status(201).json({ success: true, data: campaign });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ success: false, error: message });
  }
});

// GET /api/v1/campaigns
router.get('/', async (_req: Request, res: Response) => {
  try {
    const campaigns = await prisma.campaign.findMany({ orderBy: { createdAt: 'desc' } });
    res.status(200).json({ success: true, data: campaigns });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ success: false, error: message });
  }
});

// GET /api/v1/campaigns/:id
router.get('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const campaign = await prisma.campaign.findUnique({ where: { id } });
    if (!campaign) {
      res.status(404).json({ success: false, error: `Campaign ${id} not found` });
      return;
    }
    res.status(200).json({ success: true, data: campaign });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ success: false, error: message });
  }
});

// POST /api/v1/campaigns/:id/launch
// Calls Template Service via gRPC (protected by circuit breaker) to render the template.
router.post('/:id/launch', async (req: Request, res: Response) => {
  const { id } = req.params;
  const variables = (req.body?.variables ?? {}) as Record<string, string>;

  try {
    const campaign = await prisma.campaign.findUnique({ where: { id } });
    if (!campaign) {
      res.status(404).json({ success: false, error: `Campaign ${id} not found` });
      return;
    }

    await prisma.campaign.update({ where: { id }, data: { status: 'LAUNCHING' } });

    const rendered = await renderTemplate({ templateId: campaign.templateId, variables });

    if (rendered.fallback) {
      // Circuit breaker fired — keep campaign in LAUNCHING so it can be retried.
      res.status(503).json({
        success: false,
        error: 'Template Service is unavailable. Circuit breaker is open.',
        fallback: rendered,
        circuitBreaker: getBreakerStats(),
      });
      return;
    }

    await prisma.campaign.update({ where: { id }, data: { status: 'ACTIVE' } });

    res.status(200).json({
      success: true,
      data: {
        campaignId: id,
        status: 'ACTIVE',
        rendered: {
          templateId: rendered.templateId,
          subject: rendered.subject,
          body: rendered.body,
        },
        circuitBreaker: getBreakerStats(),
      },
    });
  } catch (err) {
    await prisma.campaign.update({ where: { id }, data: { status: 'FAILED' } }).catch(() => {});
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ success: false, error: message });
  }
});

// GET /api/v1/campaigns/circuit-breaker/status
// Diagnostic endpoint to inspect circuit breaker state.
router.get('/circuit-breaker/status', (_req: Request, res: Response) => {
  res.status(200).json({ success: true, data: getBreakerStats() });
});

export default router;
