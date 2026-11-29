import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import prisma from '../src/lib/prisma';

describe('Sprint 2 Feature F-07: Dentist Specialty Filtering & Doctor Profiles', () => {
  const mockDentists = [
    {
      id: 'dentist-somchai',
      name: 'ทพ.สมชาย ใจดี',
      specialty: 'ทันตกรรมทั่วไป',
      isActive: true,
      schedules: [{ slots: [{ id: 's1' }, { id: 's2' }, { id: 's3' }, { id: 's4' }] }],
    },
    {
      id: 'dentist-suda',
      name: 'ทพญ.สุดา รักฟัน',
      specialty: 'ทันตกรรมเพื่อความงาม',
      isActive: true,
      schedules: [{ slots: [{ id: 's5' }] }],
    },
    {
      id: 'dentist-pravit',
      name: 'ทพ.ประวิทย์ จัดฟันเก่ง',
      specialty: 'ทันตกรรมจัดฟัน',
      isActive: true,
      schedules: [{ slots: [] }],
    },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('TEST-S2-F07-01: GET /api/dentists?specialty=จัดฟัน returns matching dentists and meta.specialties', async () => {
    vi.spyOn(prisma.dentist, 'findMany').mockResolvedValue(mockDentists as any);

    const res = await request(app).get('/api/dentists').query({ specialty: 'จัดฟัน' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe('dentist-pravit');
    expect(res.body.meta.total).toBe(1);
    expect(res.body.meta.specialties).toContain('ทันตกรรมจัดฟัน');
    expect(res.body.meta.specialties).toContain('ทันตกรรมทั่วไป');
  });

  it('TEST-S2-F07-02: GET /api/dentists?search=สมชาย matches by name and returns availableSlotCount', async () => {
    vi.spyOn(prisma.dentist, 'findMany').mockResolvedValue(mockDentists as any);

    const res = await request(app).get('/api/dentists').query({ search: 'สมชาย' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].name).toBe('ทพ.สมชาย ใจดี');
    expect(res.body.data[0].availableSlotCount).toBe(4);
  });

  it('TEST-S2-F07-03: GET /api/dentists?specialty=NonExistentSpecialty returns 200 with empty data array', async () => {
    vi.spyOn(prisma.dentist, 'findMany').mockResolvedValue(mockDentists as any);

    const res = await request(app).get('/api/dentists').query({ specialty: 'NonExistentSpecialty' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual([]);
    expect(res.body.meta.total).toBe(0);
  });

  it('TEST-S2-F07-04: GET /api/dentists with no query params returns all active dentists (Sprint 1 backward-compatible)', async () => {
    vi.spyOn(prisma.dentist, 'findMany').mockResolvedValue(mockDentists as any);

    const res = await request(app).get('/api/dentists');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.meta.total).toBe(3);
  });
});
