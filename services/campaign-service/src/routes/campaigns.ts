import { randomUUID } from 'crypto';
import { Router, Request, Response } from 'express';
import prisma from '../db';
import { renderTemplate, getBreakerStats } from '../grpc/templateClient';
import { publishOutreachRequested } from '../messaging/producer';

const router = Router();

// POST /api/v1/campaigns
router.post('/', async (req: Request, res: Response) => {
  const { name, templateId, prospectIds } = req.body as {
    name?: string;
    templateId?: string;
    prospectIds?: unknown;
  };

  if (!name || !templateId) {
    res.status(400).json({ success: false, error: 'name and templateId are required' });
    return;
  }

  if (prospectIds !== undefined && !Array.isArray(prospectIds)) {
    res.status(400).json({ success: false, error: 'prospectIds must be an array of strings' });
    return;
  }

  if (Array.isArray(prospectIds) && prospectIds.some((id) => typeof id !== 'string')) {
    res.status(400).json({ success: false, error: 'prospectIds must be an array of strings' });
    return;
  }

  try {
    const campaign = await prisma.campaign.create({
      data: { name, templateId, prospectIds: prospectIds ?? [], status: 'DRAFT' },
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

// PATCH /api/v1/campaigns/:id
router.patch('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, templateId, prospectIds } = req.body as {
    name?: string;
    templateId?: string;
    prospectIds?: unknown;
  };

  if (name === undefined && templateId === undefined && prospectIds === undefined) {
    res.status(400).json({ success: false, error: 'At least one of name, templateId, or prospectIds must be provided' });
    return;
  }

  if (prospectIds !== undefined && !Array.isArray(prospectIds)) {
    res.status(400).json({ success: false, error: 'prospectIds must be an array of strings' });
    return;
  }

  if (Array.isArray(prospectIds) && prospectIds.some((pid) => typeof pid !== 'string')) {
    res.status(400).json({ success: false, error: 'prospectIds must be an array of strings' });
    return;
  }

  try {
    const existing = await prisma.campaign.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, error: `Campaign ${id} not found` });
      return;
    }

    const updated = await prisma.campaign.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(templateId !== undefined && { templateId }),
        ...(prospectIds !== undefined && { prospectIds: prospectIds as string[] }),
      },
    });
    res.status(200).json({ success: true, data: updated });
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

    const correlationId = randomUUID();
    const prospects = campaign.prospectIds.length > 0 ? campaign.prospectIds : ['default'];

    const eventIds = await Promise.all(
      prospects.map((prospectId) =>
        publishOutreachRequested({
          correlationId,
          campaignId: id,
          prospectId,
          recipient: variables[`recipient_${prospectId}`] ?? variables['recipient'] ?? `prospect+${prospectId}@example.com`,
          subject: rendered.subject ?? '',
          body: rendered.body ?? '',
        }),
      ),
    );

    await prisma.campaign.update({ where: { id }, data: { status: 'ACTIVE' } });

    res.status(200).json({
      success: true,
      data: {
        campaignId: id,
        status: 'ACTIVE',
        correlationId,
        outreachEventIds: eventIds,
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
