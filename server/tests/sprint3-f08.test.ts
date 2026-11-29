import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { Role, AppointmentStatus, SlotStatus } from '@prisma/client';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import { generateToken } from '../src/utils/jwt';

describe('Sprint 3 Feature F-08: Clinic Appointment Analytics Dashboard (Staff-Only)', () => {
  const staffToken = generateToken({
    id: 'usr-staff-1',
    email: 'staff@clinic.com',
    fullName: 'สมหญิง ผู้ช่วยทันตแพทย์',
    role: Role.STAFF,
  });

  const customerToken = generateToken({
    id: 'usr-cust-1',
    email: 'customer1@test.com',
    fullName: 'สมศักดิ์ รักฟันดี',
    role: Role.CUSTOMER,
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('TEST-S3-F08-01: GET /api/admin/analytics as STAFF returns accurate volume, cancellation rate, slot utilization & top services', async () => {
    vi.spyOn(prisma.appointment, 'findMany').mockResolvedValue([
      { status: AppointmentStatus.CONFIRMED, serviceType: 'ขูดหินปูนและขัดฟัน' },
      { status: AppointmentStatus.CONFIRMED, serviceType: 'ขูดหินปูนและขัดฟัน' },
      { status: AppointmentStatus.CONFIRMED, serviceType: 'ฟอกสีฟัน' },
      { status: AppointmentStatus.CONFIRMED, serviceType: 'ขูดหินปูนและขัดฟัน' },
      { status: AppointmentStatus.PENDING_REVIEW, serviceType: 'อุดฟัน' },
      { status: AppointmentStatus.PENDING_REVIEW, serviceType: 'ขูดหินปูนและขัดฟัน' },
      { status: AppointmentStatus.COMPLETED, serviceType: 'ฟอกสีฟัน' },
      { status: AppointmentStatus.CANCELLED_CONFLICT, serviceType: 'ขูดหินปูนและขัดฟัน' },
      { status: AppointmentStatus.CANCELLED_BY_CUSTOMER, serviceType: 'อุดฟัน' },
      { status: AppointmentStatus.CANCELLED_BY_CUSTOMER, serviceType: 'ถอนฟัน' },
    ] as any);

    vi.spyOn(prisma.timeSlot, 'findMany').mockResolvedValue([
      ...Array.from({ length: 5 }, () => ({ status: SlotStatus.BOOKED })),
      ...Array.from({ length: 15 }, () => ({ status: SlotStatus.AVAILABLE })),
    ] as any);

    const res = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${staffToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalAppointments).toBe(10);
    expect(res.body.data.statusBreakdown.CONFIRMED).toBe(4);
    expect(res.body.data.statusBreakdown.CANCELLED_CONFLICT).toBe(1);
    expect(res.body.data.statusBreakdown.CANCELLED_BY_CUSTOMER).toBe(2);
    expect(res.body.data.cancellationRatePercent).toBe(30);
    expect(res.body.data.slotUtilization.totalSlots).toBe(20);
    expect(res.body.data.slotUtilization.bookedSlots).toBe(5);
    expect(res.body.data.slotUtilization.availableSlots).toBe(15);
    expect(res.body.data.slotUtilization.utilizationRatePercent).toBe(25);
    expect(res.body.data.topServices[0]).toEqual({ serviceType: 'ขูดหินปูนและขัดฟัน', count: 5 });
  });

  it('TEST-S3-F08-02: GET /api/admin/analytics handles empty database (0 appointments / 0 slots) without NaN', async () => {
    vi.spyOn(prisma.appointment, 'findMany').mockResolvedValue([] as any);
    vi.spyOn(prisma.timeSlot, 'findMany').mockResolvedValue([] as any);

    const res = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${staffToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalAppointments).toBe(0);
    expect(res.body.data.cancellationRatePercent).toBe(0);
    expect(res.body.data.slotUtilization.utilizationRatePercent).toBe(0);
    expect(res.body.data.topServices).toEqual([]);
  });

  it('TEST-S3-F08-03: GET /api/admin/analytics as CUSTOMER returns 403 Forbidden (BR-05)', async () => {
    const res = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('TEST-S3-F08-04: GET /api/admin/analytics without token returns 401 Unauthorized (NFR-01)', async () => {
    const res = await request(app).get('/api/admin/analytics');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
