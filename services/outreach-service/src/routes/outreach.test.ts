import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../index';

// ── Shared fixture ────────────────────────────────────────────────────────────
const mockOutreach = vi.hoisted(() => ({
  id: 'cuid-1',
  eventId: 'evt-1',
  correlationId: 'corr-1',
  campaignId: 'camp-1',
  prospectId: 'pros-1',
  recipient: 'alice@acme.com',
  subject: 'Hello Alice',
  body: '<p>Hello</p>',
  status: 'SENT' as const,
  errorCode: null,
  retryable: null,
  processedAt: new Date('2026-01-01T12:00:00Z'),
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
}));

// ── Prisma mock ───────────────────────────────────────────────────────────────
vi.mock('../db', () => ({
  default: {
    outreach: {
      findMany: vi.fn().mockResolvedValue([mockOutreach]),
      findUnique: vi.fn().mockResolvedValue(mockOutreach),
    },
    $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
  },
}));

import prisma from '../db';

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.outreach.findMany).mockResolvedValue([mockOutreach]);
  vi.mocked(prisma.outreach.findUnique).mockResolvedValue(mockOutreach);
});

// ── GET / ─────────────────────────────────────────────────────────────────────
describe('GET /api/v1/outreach', () => {
  it('returns list of outreach records', async () => {
    const res = await request(app).get('/api/v1/outreach');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe('cuid-1');
    expect(prisma.outreach.findMany).toHaveBeenCalledOnce();
  });

  it('returns empty array when no records exist', async () => {
    vi.mocked(prisma.outreach.findMany).mockResolvedValue([]);

    const res = await request(app).get('/api/v1/outreach');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual([]);
  });

  it('filters by campaignId', async () => {
    const res = await request(app).get('/api/v1/outreach?campaignId=camp-1');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(prisma.outreach.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ campaignId: 'camp-1' }) }),
    );
  });

  it('filters by status', async () => {
    const res = await request(app).get('/api/v1/outreach?status=SENT');

    expect(res.status).toBe(200);
    expect(prisma.outreach.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ status: 'SENT' }) }),
    );
  });

  it('filters by both campaignId and status', async () => {
    const res = await request(app).get('/api/v1/outreach?campaignId=camp-1&status=FAILED');

    expect(res.status).toBe(200);
    expect(prisma.outreach.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ campaignId: 'camp-1', status: 'FAILED' }),
      }),
    );
  });

  it('accepts all valid status values', async () => {
    for (const status of ['PENDING', 'PROCESSING', 'SENT', 'FAILED']) {
      const res = await request(app).get(`/api/v1/outreach?status=${status}`);
      expect(res.status).toBe(200);
    }
  });

  it('rejects an invalid status with 400', async () => {
    const res = await request(app).get('/api/v1/outreach?status=ARCHIVED');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/status must be one of/i);
  });
});

// ── GET /:id ──────────────────────────────────────────────────────────────────
describe('GET /api/v1/outreach/:id', () => {
  it('returns the outreach record for a valid id', async () => {
    const res = await request(app).get('/api/v1/outreach/cuid-1');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe('cuid-1');
    expect(res.body.data.campaignId).toBe('camp-1');
    expect(res.body.data.recipient).toBe('alice@acme.com');
    expect(prisma.outreach.findUnique).toHaveBeenCalledWith({ where: { id: 'cuid-1' } });
  });

  it('returns 404 for an unknown id', async () => {
    vi.mocked(prisma.outreach.findUnique).mockResolvedValue(null);

    const res = await request(app).get('/api/v1/outreach/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/not found/i);
  });

  it('returns all expected fields', async () => {
    const res = await request(app).get('/api/v1/outreach/cuid-1');

    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d).toHaveProperty('id');
    expect(d).toHaveProperty('eventId');
    expect(d).toHaveProperty('correlationId');
    expect(d).toHaveProperty('campaignId');
    expect(d).toHaveProperty('prospectId');
    expect(d).toHaveProperty('recipient');
    expect(d).toHaveProperty('subject');
    expect(d).toHaveProperty('body');
    expect(d).toHaveProperty('status');
    expect(d).toHaveProperty('createdAt');
    expect(d).toHaveProperty('updatedAt');
  });
});
