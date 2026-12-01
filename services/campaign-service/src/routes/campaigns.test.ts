import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../index';

// ── Prisma mock ───────────────────────────────────────────────────────────────
vi.mock('../db', () => {
  const campaign = {
    id: 'cuid-1',
    name: 'Q1 Outreach',
    templateId: 'tmpl-1',
    prospectIds: ['p-1', 'p-2'],
    status: 'DRAFT',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
  };

  return {
    default: {
      campaign: {
        create: vi.fn().mockResolvedValue(campaign),
        findMany: vi.fn().mockResolvedValue([campaign]),
        findUnique: vi.fn().mockResolvedValue(campaign),
        update: vi.fn().mockImplementation(({ data }) =>
          Promise.resolve({ ...campaign, ...data }),
        ),
      },
    },
  };
});

// ── gRPC mock ─────────────────────────────────────────────────────────────────
vi.mock('../grpc/templateClient', () => ({
  renderTemplate: vi.fn().mockResolvedValue({
    templateId: 'tmpl-1',
    subject: 'Hello Alice',
    body: 'Body text',
    fallback: false,
  }),
  getBreakerStats: vi.fn().mockReturnValue({
    state: 'CLOSED',
    fires: 1,
    successes: 1,
    failures: 0,
    fallbacks: 0,
    rejects: 0,
    timeouts: 0,
  }),
}));

// ─────────────────────────────────────────────────────────────────────────────

import prisma from '../db';

beforeEach(() => {
  vi.clearAllMocks();
});

// ── POST / ────────────────────────────────────────────────────────────────────
describe('POST /api/v1/campaigns', () => {
  it('creates a campaign with name, templateId, and prospectIds', async () => {
    const res = await request(app)
      .post('/api/v1/campaigns')
      .send({ name: 'Q1 Outreach', templateId: 'tmpl-1', prospectIds: ['p-1', 'p-2'] });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Q1 Outreach');
    expect(res.body.data.prospectIds).toEqual(['p-1', 'p-2']);
    expect(prisma.campaign.create).toHaveBeenCalledOnce();
  });

  it('creates a campaign without prospectIds (defaults to [])', async () => {
    const res = await request(app)
      .post('/api/v1/campaigns')
      .send({ name: 'Q1 Outreach', templateId: 'tmpl-1' });

    expect(res.status).toBe(201);
    expect(prisma.campaign.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ prospectIds: [] }) }),
    );
  });

  it('returns 400 when name is missing', async () => {
    const res = await request(app)
      .post('/api/v1/campaigns')
      .send({ templateId: 'tmpl-1' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/name and templateId are required/);
  });

  it('returns 400 when templateId is missing', async () => {
    const res = await request(app)
      .post('/api/v1/campaigns')
      .send({ name: 'Q1 Outreach' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/name and templateId are required/);
  });

  it('returns 400 when prospectIds is not an array', async () => {
    const res = await request(app)
      .post('/api/v1/campaigns')
      .send({ name: 'Q1 Outreach', templateId: 'tmpl-1', prospectIds: 'not-an-array' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/array of strings/);
  });

  it('returns 400 when prospectIds contains non-strings', async () => {
    const res = await request(app)
      .post('/api/v1/campaigns')
      .send({ name: 'Q1 Outreach', templateId: 'tmpl-1', prospectIds: [1, 2] });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/array of strings/);
  });
});

// ── GET / ─────────────────────────────────────────────────────────────────────
describe('GET /api/v1/campaigns', () => {
  it('returns a list of campaigns', async () => {
    const res = await request(app).get('/api/v1/campaigns');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data).toHaveLength(1);
  });
});

// ── GET /:id ──────────────────────────────────────────────────────────────────
describe('GET /api/v1/campaigns/:id', () => {
  it('returns a campaign by ID', async () => {
    const res = await request(app).get('/api/v1/campaigns/cuid-1');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe('cuid-1');
  });

  it('returns 404 when campaign does not exist', async () => {
    vi.mocked(prisma.campaign.findUnique).mockResolvedValueOnce(null);

    const res = await request(app).get('/api/v1/campaigns/nonexistent');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

// ── PATCH /:id ────────────────────────────────────────────────────────────────
describe('PATCH /api/v1/campaigns/:id', () => {
  it('updates campaign name', async () => {
    const res = await request(app)
      .patch('/api/v1/campaigns/cuid-1')
      .send({ name: 'Updated Name' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(prisma.campaign.update).toHaveBeenCalledOnce();
  });

  it('updates prospectIds', async () => {
    const res = await request(app)
      .patch('/api/v1/campaigns/cuid-1')
      .send({ prospectIds: ['p-3', 'p-4'] });

    expect(res.status).toBe(200);
    expect(prisma.campaign.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { prospectIds: ['p-3', 'p-4'] } }),
    );
  });

  it('returns 400 when body is empty', async () => {
    const res = await request(app)
      .patch('/api/v1/campaigns/cuid-1')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/At least one/);
  });

  it('returns 400 when prospectIds is not an array', async () => {
    const res = await request(app)
      .patch('/api/v1/campaigns/cuid-1')
      .send({ prospectIds: 'bad' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/array of strings/);
  });

  it('returns 404 when campaign does not exist', async () => {
    vi.mocked(prisma.campaign.findUnique).mockResolvedValueOnce(null);

    const res = await request(app)
      .patch('/api/v1/campaigns/nonexistent')
      .send({ name: 'New Name' });

    expect(res.status).toBe(404);
  });
});

// ── POST /:id/launch ──────────────────────────────────────────────────────────
describe('POST /api/v1/campaigns/:id/launch', () => {
  it('launches a campaign and returns rendered template', async () => {
    const res = await request(app)
      .post('/api/v1/campaigns/cuid-1/launch')
      .send({ variables: { firstName: 'Alice' } });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ACTIVE');
    expect(res.body.data.rendered.subject).toBe('Hello Alice');
  });

  it('returns 503 when circuit breaker fires fallback', async () => {
    const { renderTemplate } = await import('../grpc/templateClient');
    vi.mocked(renderTemplate).mockResolvedValueOnce({
      templateId: 'unavailable',
      subject: '[Template Service unavailable]',
      body: '[Could not render template]',
      fallback: true,
    });

    const res = await request(app)
      .post('/api/v1/campaigns/cuid-1/launch')
      .send({});

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/Circuit breaker/i);
  });

  it('returns 404 when campaign does not exist', async () => {
    vi.mocked(prisma.campaign.findUnique).mockResolvedValueOnce(null);

    const res = await request(app)
      .post('/api/v1/campaigns/nonexistent/launch')
      .send({});

    expect(res.status).toBe(404);
  });
});

// ── GET /circuit-breaker/status ───────────────────────────────────────────────
describe('GET /api/v1/campaigns/circuit-breaker/status', () => {
  it('returns circuit breaker stats', async () => {
    const res = await request(app).get('/api/v1/campaigns/circuit-breaker/status');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.state).toBe('CLOSED');
  });
});
