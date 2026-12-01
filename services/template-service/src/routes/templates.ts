import { Router, Request, Response } from 'express';
import prisma from '../db';

const router = Router();

// POST /api/v1/templates
router.post('/', async (req: Request, res: Response) => {
  const { name, subject, body } = req.body as { name?: string; subject?: string; body?: string };

  if (!name || !subject || !body) {
    res.status(400).json({ success: false, error: 'name, subject, and body are required' });
    return;
  }

  try {
    const template = await prisma.template.create({ data: { name, subject, body } });
    res.status(201).json({ success: true, data: template });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ success: false, error: message });
  }
});

// GET /api/v1/templates
router.get('/', async (_req: Request, res: Response) => {
  try {
    const templates = await prisma.template.findMany({ orderBy: { createdAt: 'desc' } });
    res.status(200).json({ success: true, data: templates });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ success: false, error: message });
  }
});

// GET /api/v1/templates/:id
router.get('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const template = await prisma.template.findUnique({ where: { id } });
    if (!template) {
      res.status(404).json({ success: false, error: `Template ${id} not found` });
      return;
    }
    res.status(200).json({ success: true, data: template });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ success: false, error: message });
  }
});

// PATCH /api/v1/templates/:id
router.patch('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, subject, body } = req.body as { name?: string; subject?: string; body?: string };

  if (!name && !subject && !body) {
    res.status(400).json({ success: false, error: 'At least one of name, subject, or body must be provided' });
    return;
  }

  try {
    const existing = await prisma.template.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, error: `Template ${id} not found` });
      return;
    }

    const updated = await prisma.template.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(subject !== undefined && { subject }),
        ...(body !== undefined && { body }),
      },
    });
    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ success: false, error: message });
  }
});

export default router;
