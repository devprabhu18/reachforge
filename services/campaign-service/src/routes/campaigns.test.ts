import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../index';

// ── Shared fixture (hoisted so vi.mock factories can reference it) ────────────
const mockCampaign = vi.hoisted(() => ({
  id: 'cuid-1',
  name: 'Q1 Outreach',
  templateId: 'tmpl-1',
  prospectIds: ['p-1', 'p-2'],
  status: 'DRAFT',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
}));

vi.mock('../db', () => ({
  default: {
    campaign: {
      create: vi.fn().mockResolvedValue(mockCampaign),
      findMany: vi.fn().mockResolvedValue([mockCampaign]),
      findUnique: vi.fn().mockResolvedValue(mockCampaign),
      update: vi.fn().mockImplementation(({ data }) =>
        Promise.resolve({ ...mockCampaign, ...data }),
      ),
    },
  },
}));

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

// ── Prospect client mock ──────────────────────────────────────────────────────
vi.mock('../http/prospectClient', () => ({
  validateProspects: vi.fn().mockResolvedValue({
    ok: true,
    prospects: [
      { id: 'p-1', email: 'alice@example.com', firstName: 'Alice', lastName: 'Smith', company: 'Acme' },
      { id: 'p-2', email: 'bob@example.com', firstName: 'Bob', lastName: 'Jones', company: 'Acme' },
    ],
  }),
}));

// ─────────────────────────────────────────────────────────────────────────────

import prisma from '../db';
import { validateProspects } from '../http/prospectClient';
import { renderTemplate } from '../grpc/templateClient';

beforeEach(() => {
  vi.clearAllMocks();
});

// ── POST / ────────────────────────────────────────────────────────────────────
describe('POST /api/v1/campaigns', () => {
  it('creates a campaign with prospectIds', async () => {
    const res = await request(app)
      .post('/api/v1/campaigns')
      .send({ name: 'Q1 Outreach', templateId: 'tmpl-1', prospectIds: ['p-1', 'p-2'] });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(prisma.campaign.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ prospectIds: ['p-1', 'p-2'] }) }),
    );
  });

  it('defaults prospectIds to [] when not supplied', async () => {
    const res = await request(app)
      .post('/api/v1/campaigns')
      .send({ name: 'Q1 Outreach', templateId: 'tmpl-1' });

    expect(res.status).toBe(201);
    expect(prisma.campaign.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ prospectIds: [] }) }),
    );
  });

  it('returns 400 when name is missing', async () => {
    const res = await request(app).post('/api/v1/campaigns').send({ templateId: 'tmpl-1' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/name and templateId/);
  });

  it('returns 400 when prospectIds is not an array', async () => {
    const res = await request(app)
      .post('/api/v1/campaigns')
      .send({ name: 'Q1', templateId: 'tmpl-1', prospectIds: 'bad' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/array of strings/);
  });

  it('returns 400 when prospectIds contains non-strings', async () => {
    const res = await request(app)
      .post('/api/v1/campaigns')
      .send({ name: 'Q1', templateId: 'tmpl-1', prospectIds: [1, 2] });
    expect(res.status).toBe(400);
  });
});

// ── GET / ─────────────────────────────────────────────────────────────────────
describe('GET /api/v1/campaigns', () => {
  it('returns all campaigns', async () => {
    const res = await request(app).get('/api/v1/campaigns');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

// ── GET /:id ──────────────────────────────────────────────────────────────────
describe('GET /api/v1/campaigns/:id', () => {
  it('returns a campaign', async () => {
    const res = await request(app).get('/api/v1/campaigns/cuid-1');
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe('cuid-1');
    expect(res.body.data.prospectIds).toEqual(['p-1', 'p-2']);
  });

  it('returns 404 when not found', async () => {
    vi.mocked(prisma.campaign.findUnique).mockResolvedValueOnce(null);
    const res = await request(app).get('/api/v1/campaigns/nonexistent');
    expect(res.status).toBe(404);
  });
});

// ── PATCH /:id ────────────────────────────────────────────────────────────────
describe('PATCH /api/v1/campaigns/:id', () => {
  it('updates campaign name', async () => {
    const res = await request(app)
      .patch('/api/v1/campaigns/cuid-1')
      .send({ name: 'Updated' });
    expect(res.status).toBe(200);
    expect(prisma.campaign.update).toHaveBeenCalledOnce();
  });

  it('replaces prospectIds', async () => {
    const res = await request(app)
      .patch('/api/v1/campaigns/cuid-1')
      .send({ prospectIds: ['p-3'] });
    expect(res.status).toBe(200);
    expect(prisma.campaign.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { prospectIds: ['p-3'] } }),
    );
  });

  it('returns 400 on empty body', async () => {
    const res = await request(app).patch('/api/v1/campaigns/cuid-1').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/At least one/);
  });

  it('returns 404 when campaign not found', async () => {
    vi.mocked(prisma.campaign.findUnique).mockResolvedValueOnce(null);
    const res = await request(app)
      .patch('/api/v1/campaigns/nonexistent')
      .send({ name: 'New' });
    expect(res.status).toBe(404);
  });
});

// ── POST /:id/launch — prospect validation ────────────────────────────────────
describe('POST /api/v1/campaigns/:id/launch — prospect validation', () => {
  it('succeeds when all prospects are valid', async () => {
    const res = await request(app)
      .post('/api/v1/campaigns/cuid-1/launch')
      .send({ variables: { firstName: 'Alice' } });

    expect(res.status).toBe(200);
    expect(validateProspects).toHaveBeenCalledWith(['p-1', 'p-2'], expect.any(String));
    expect(res.body.data.status).toBe('ACTIVE');
  });

  it('returns 422 when a prospect ID is not found', async () => {
    vi.mocked(validateProspects).mockResolvedValueOnce({
      ok: false,
      error: 'Prospect p-99 not found',
      kind: 'NOT_FOUND',
    });

    const res = await request(app)
      .post('/api/v1/campaigns/cuid-1/launch')
      .send({});

    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/p-99/);
    expect(res.body.kind).toBe('NOT_FOUND');
    // Should NOT proceed to template rendering
    expect(renderTemplate).not.toHaveBeenCalled();
  });

  it('returns 503 when Prospect Service is down', async () => {
    vi.mocked(validateProspects).mockResolvedValueOnce({
      ok: false,
      error: 'Prospect Service unavailable',
      kind: 'SERVICE_ERROR',
    });

    const res = await request(app)
      .post('/api/v1/campaigns/cuid-1/launch')
      .send({});

    expect(res.status).toBe(503);
    expect(res.body.kind).toBe('SERVICE_ERROR');
    expect(renderTemplate).not.toHaveBeenCalled();
  });

  it('returns 503 when Prospect Service times out', async () => {
    vi.mocked(validateProspects).mockResolvedValueOnce({
      ok: false,
      error: 'Prospect Service timed out',
      kind: 'TIMEOUT',
    });

    const res = await request(app)
      .post('/api/v1/campaigns/cuid-1/launch')
      .send({});

    expect(res.status).toBe(503);
    expect(res.body.kind).toBe('TIMEOUT');
  });

  it('skips prospect validation when prospectIds is empty', async () => {
    vi.mocked(prisma.campaign.findUnique).mockResolvedValueOnce({
      ...mockCampaign,
      prospectIds: [],
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);

    const res = await request(app)
      .post('/api/v1/campaigns/cuid-1/launch')
      .send({});

    expect(res.status).toBe(200);
    expect(validateProspects).not.toHaveBeenCalled();
  });

  it('returns 503 when circuit breaker fires fallback', async () => {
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
    expect(res.body.error).toMatch(/Circuit breaker/);
  });

  it('returns 404 when campaign does not exist', async () => {
    vi.mocked(prisma.campaign.findUnique).mockResolvedValueOnce(null);
    const res = await request(app)
      .post('/api/v1/campaigns/nonexistent/launch')
      .send({});
    expect(res.status).toBe(404);
  });

  it('propagates x-request-id header to prospect validation', async () => {
    await request(app)
      .post('/api/v1/campaigns/cuid-1/launch')
      .set('x-request-id', 'trace-abc-123')
      .send({});

    expect(validateProspects).toHaveBeenCalledWith(
      expect.any(Array),
      'trace-abc-123',
    );
  });
});

// ── GET /circuit-breaker/status ───────────────────────────────────────────────
describe('GET /api/v1/campaigns/circuit-breaker/status', () => {
  it('returns circuit breaker stats', async () => {
    const res = await request(app).get('/api/v1/campaigns/circuit-breaker/status');
    expect(res.status).toBe(200);
    expect(res.body.data.state).toBe('CLOSED');
  });
});
