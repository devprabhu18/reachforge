import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../index';

// ── Shared fixture ────────────────────────────────────────────────────────────
const mockProspect = vi.hoisted(() => ({
  id: 'cuid-1',
  email: 'alice@example.com',
  firstName: 'Alice',
  lastName: 'Smith',
  company: 'Acme Corp',
  phone: '+1-555-0100',
  source: 'web',
  status: 'NEW',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
}));

// ── Prisma mock ───────────────────────────────────────────────────────────────
vi.mock('../db', () => ({
  default: {
    prospect: {
      create: vi.fn().mockResolvedValue(mockProspect),
      findMany: vi.fn().mockResolvedValue([mockProspect]),
      findUnique: vi.fn().mockResolvedValue(mockProspect),
      update: vi.fn().mockImplementation(({ data }) =>
        Promise.resolve({ ...mockProspect, ...data }),
      ),
    },
  },
}));

import prisma from '../db';

beforeEach(() => {
  vi.clearAllMocks();
});

// ── POST / ────────────────────────────────────────────────────────────────────
describe('POST /api/v1/prospects', () => {
  it('creates a prospect with all required fields', async () => {
    const res = await request(app)
      .post('/api/v1/prospects')
      .send({ email: 'alice@example.com', firstName: 'Alice', lastName: 'Smith' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe('alice@example.com');
    expect(prisma.prospect.create).toHaveBeenCalledOnce();
  });

  it('creates a prospect with all optional fields', async () => {
    const res = await request(app)
      .post('/api/v1/prospects')
      .send({
        email: 'alice@example.com',
        firstName: 'Alice',
        lastName: 'Smith',
        company: 'Acme Corp',
        phone: '+1-555-0100',
        source: 'web',
        status: 'CONTACTED',
      });

    expect(res.status).toBe(201);
    expect(prisma.prospect.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          phone: '+1-555-0100',
          source: 'web',
          status: 'CONTACTED',
        }),
      }),
    );
  });

  it('defaults status to NEW when omitted', async () => {
    const res = await request(app)
      .post('/api/v1/prospects')
      .send({ email: 'alice@example.com', firstName: 'Alice', lastName: 'Smith' });

    expect(res.status).toBe(201);
    expect(prisma.prospect.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'NEW' }),
      }),
    );
  });

  it('returns 400 when email is missing', async () => {
    const res = await request(app)
      .post('/api/v1/prospects')
      .send({ firstName: 'Alice', lastName: 'Smith' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/email, firstName, and lastName are required/);
  });

  it('returns 400 when firstName is missing', async () => {
    const res = await request(app)
      .post('/api/v1/prospects')
      .send({ email: 'alice@example.com', lastName: 'Smith' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/);
  });

  it('returns 400 when lastName is missing', async () => {
    const res = await request(app)
      .post('/api/v1/prospects')
      .send({ email: 'alice@example.com', firstName: 'Alice' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/);
  });

  it('returns 400 for an invalid email format', async () => {
    const res = await request(app)
      .post('/api/v1/prospects')
      .send({ email: 'not-an-email', firstName: 'Alice', lastName: 'Smith' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/email is not valid/);
  });

  it('returns 400 for an invalid status value', async () => {
    const res = await request(app)
      .post('/api/v1/prospects')
      .send({ email: 'alice@example.com', firstName: 'Alice', lastName: 'Smith', status: 'INVALID' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/status must be one of/);
  });

  it('returns 409 on duplicate email', async () => {
    vi.mocked(prisma.prospect.create).mockRejectedValueOnce(
      new Error('Unique constraint failed on the fields: (`email`)'),
    );

    const res = await request(app)
      .post('/api/v1/prospects')
      .send({ email: 'alice@example.com', firstName: 'Alice', lastName: 'Smith' });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already exists/);
  });
});

// ── GET / ─────────────────────────────────────────────────────────────────────
describe('GET /api/v1/prospects', () => {
  it('returns a list of prospects', async () => {
    const res = await request(app).get('/api/v1/prospects');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].email).toBe('alice@example.com');
  });

  it('returns an empty array when no prospects exist', async () => {
    vi.mocked(prisma.prospect.findMany).mockResolvedValueOnce([]);

    const res = await request(app).get('/api/v1/prospects');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });
});

// ── GET /:id ──────────────────────────────────────────────────────────────────
describe('GET /api/v1/prospects/:id', () => {
  it('returns a prospect by ID', async () => {
    const res = await request(app).get('/api/v1/prospects/cuid-1');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe('cuid-1');
    expect(res.body.data.phone).toBe('+1-555-0100');
    expect(res.body.data.status).toBe('NEW');
  });

  it('returns 404 when prospect does not exist', async () => {
    vi.mocked(prisma.prospect.findUnique).mockResolvedValueOnce(null);

    const res = await request(app).get('/api/v1/prospects/nonexistent');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/not found/);
  });
});

// ── PATCH /:id ────────────────────────────────────────────────────────────────
describe('PATCH /api/v1/prospects/:id', () => {
  it('updates a prospect name', async () => {
    const res = await request(app)
      .patch('/api/v1/prospects/cuid-1')
      .send({ firstName: 'Alicia' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(prisma.prospect.update).toHaveBeenCalledOnce();
  });

  it('updates status and phone', async () => {
    const res = await request(app)
      .patch('/api/v1/prospects/cuid-1')
      .send({ status: 'QUALIFIED', phone: '+1-555-9999' });

    expect(res.status).toBe(200);
    expect(prisma.prospect.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'QUALIFIED', phone: '+1-555-9999' }),
      }),
    );
  });

  it('updates source', async () => {
    const res = await request(app)
      .patch('/api/v1/prospects/cuid-1')
      .send({ source: 'referral' });

    expect(res.status).toBe(200);
    expect(prisma.prospect.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ source: 'referral' }),
      }),
    );
  });

  it('returns 400 when body is empty', async () => {
    const res = await request(app)
      .patch('/api/v1/prospects/cuid-1')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/At least one field/);
  });

  it('returns 400 for an invalid email in update', async () => {
    const res = await request(app)
      .patch('/api/v1/prospects/cuid-1')
      .send({ email: 'bad-email' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/email is not valid/);
  });

  it('returns 400 for an invalid status in update', async () => {
    const res = await request(app)
      .patch('/api/v1/prospects/cuid-1')
      .send({ status: 'ARCHIVED' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/status must be one of/);
  });

  it('returns 404 when prospect does not exist', async () => {
    vi.mocked(prisma.prospect.findUnique).mockResolvedValueOnce(null);

    const res = await request(app)
      .patch('/api/v1/prospects/nonexistent')
      .send({ firstName: 'Bob' });

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('returns 409 when updating to a duplicate email', async () => {
    vi.mocked(prisma.prospect.update).mockRejectedValueOnce(
      new Error('Unique constraint failed on the fields: (`email`)'),
    );

    const res = await request(app)
      .patch('/api/v1/prospects/cuid-1')
      .send({ email: 'taken@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already exists/);
  });

  it('does not call update when findUnique returns null', async () => {
    vi.mocked(prisma.prospect.findUnique).mockResolvedValueOnce(null);

    await request(app)
      .patch('/api/v1/prospects/nonexistent')
      .send({ company: 'Acme' });

    expect(prisma.prospect.update).not.toHaveBeenCalled();
  });
});
