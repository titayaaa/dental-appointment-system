import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { Role, AppointmentStatus } from '@prisma/client';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import { generateToken } from '../src/utils/jwt';

describe('Sprint 3 Feature F-09: Automated In-App Reminders & Notices (Customer-Only, BR-04)', () => {
  const customer1Token = generateToken({
    id: 'usr-cust-1',
    email: 'customer1@test.com',
    fullName: 'สมศักดิ์ รักฟันดี',
    role: Role.CUSTOMER,
  });

  const staffToken = generateToken({
    id: 'usr-staff-1',
    email: 'staff@clinic.com',
    fullName: 'สมหญิง ผู้ช่วยทันตแพทย์',
    role: Role.STAFF,
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('TEST-S3-F09-01: returns only authenticated customer active appointment within 48h (BR-04 isolation)', async () => {
    const now = Date.now();
    const in18Hours = new Date(now + 18 * 60 * 60 * 1000);
    const findManySpy = vi.spyOn(prisma.appointment, 'findMany').mockResolvedValue([
      {
        id: 'apt-c1-18h',
        appointmentCode: 'APT-202612-101',
        customerId: 'usr-cust-1',
        status: AppointmentStatus.CONFIRMED,
        serviceType: 'ขูดหินปูนและขัดฟัน',
        staffNotes: null,
        updatedAt: new Date(now - 10 * 24 * 60 * 60 * 1000), // >7d ago so only UPCOMING_48H triggers
        dentist: { id: 'dent-1', name: 'ทพ.สมชาย ใจดี', specialty: 'ทันตกรรมทั่วไป' },
        timeSlot: { id: 'slot-1', slotStart: in18Hours, slotEnd: new Date(in18Hours.getTime() + 30 * 60000) },
      },
      // Defense-in-depth check: even if mock returned another customer's record, controller must filter by req.user.id
      {
        id: 'apt-c2-12h',
        appointmentCode: 'APT-202612-102',
        customerId: 'usr-cust-2',
        status: AppointmentStatus.CONFIRMED,
        serviceType: 'จัดฟัน',
        staffNotes: null,
        updatedAt: new Date(now - 10 * 24 * 60 * 60 * 1000),
        dentist: { id: 'dent-2', name: 'ทพญ.สุดา รักฟัน', specialty: 'ทันตกรรมจัดฟัน' },
        timeSlot: { id: 'slot-2', slotStart: new Date(now + 12 * 60 * 60 * 1000), slotEnd: new Date(now + 12.5 * 60 * 60 * 1000) },
      },
    ] as any);

    const res = await request(app)
      .get('/api/my-appointments/reminders')
      .set('Authorization', `Bearer ${customer1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(findManySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ customerId: 'usr-cust-1' }),
      })
    );
    expect(res.body.data.upcomingCount).toBe(1);
    expect(res.body.data.reminders).toHaveLength(1);
    expect(res.body.data.reminders[0]).toMatchObject({
      appointmentId: 'apt-c1-18h',
      appointmentCode: 'APT-202612-101',
      type: 'UPCOMING_48H',
    });
    expect(res.body.data.reminders[0].hoursUntilStart).toBeGreaterThanOrEqual(17);
    expect(res.body.data.reminders[0].hoursUntilStart).toBeLessThanOrEqual(19);
  });

  it('TEST-S3-F09-02: excludes appointments > 48h away and CANCELLED_BY_CUSTOMER appointments', async () => {
    const now = Date.now();
    vi.spyOn(prisma.appointment, 'findMany').mockResolvedValue([
      {
        id: 'apt-c1-72h',
        appointmentCode: 'APT-202612-201',
        customerId: 'usr-cust-1',
        status: AppointmentStatus.PENDING_REVIEW,
        serviceType: 'ตรวจสุขภาพช่องปาก',
        staffNotes: null,
        updatedAt: new Date(now - 10 * 24 * 60 * 60 * 1000),
        dentist: { id: 'dent-1', name: 'ทพ.สมชาย ใจดี', specialty: 'ทันตกรรมทั่วไป' },
        timeSlot: { id: 'slot-3', slotStart: new Date(now + 72 * 60 * 60 * 1000), slotEnd: new Date(now + 72.5 * 60 * 60 * 1000) },
      },
      {
        id: 'apt-c1-cancelled',
        appointmentCode: 'APT-202612-202',
        customerId: 'usr-cust-1',
        status: AppointmentStatus.CANCELLED_BY_CUSTOMER,
        serviceType: 'ขูดหินปูน',
        staffNotes: null,
        updatedAt: new Date(now - 2 * 60 * 60 * 1000),
        dentist: { id: 'dent-1', name: 'ทพ.สมชาย ใจดี', specialty: 'ทันตกรรมทั่วไป' },
        timeSlot: { id: 'slot-4', slotStart: new Date(now + 10 * 60 * 60 * 1000), slotEnd: new Date(now + 10.5 * 60 * 60 * 1000) },
      },
    ] as any);

    const res = await request(app)
      .get('/api/my-appointments/reminders')
      .set('Authorization', `Bearer ${customer1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.upcomingCount).toBe(0);
    expect(res.body.data.reminders).toEqual([]);
  });

  it('TEST-S3-F09-03: rejects unauthenticated (401) and STAFF (403) requests (AC-F09-3 / NFR-01)', async () => {
    const unauthRes = await request(app).get('/api/my-appointments/reminders');
    expect(unauthRes.status).toBe(401);
    expect(unauthRes.body.success).toBe(false);

    const staffRes = await request(app)
      .get('/api/my-appointments/reminders')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(staffRes.status).toBe(403);
    expect(staffRes.body.success).toBe(false);
  });

  it('TEST-S3-F09-04: includes recent CANCELLED_CONFLICT status notices (within 7 days) with staffNotes', async () => {
    const now = Date.now();
    vi.spyOn(prisma.appointment, 'findMany').mockResolvedValue([
      {
        id: 'apt-c1-conflict',
        appointmentCode: 'APT-202612-301',
        customerId: 'usr-cust-1',
        status: AppointmentStatus.CANCELLED_CONFLICT,
        serviceType: 'ถอนฟันคุด',
        staffNotes: 'ทันตแพทย์ติดภารกิจฉุกเฉิน กรุณาเลือกวันนัดใหม่',
        updatedAt: new Date(now - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        dentist: { id: 'dent-1', name: 'ทพ.สมชาย ใจดี', specialty: 'ทันตกรรมทั่วไป' },
        timeSlot: { id: 'slot-5', slotStart: new Date(now + 96 * 60 * 60 * 1000), slotEnd: new Date(now + 96.5 * 60 * 60 * 1000) },
      },
    ] as any);

    const res = await request(app)
      .get('/api/my-appointments/reminders')
      .set('Authorization', `Bearer ${customer1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.upcomingCount).toBe(0);
    expect(res.body.data.reminders).toHaveLength(1);
    expect(res.body.data.reminders[0]).toMatchObject({
      appointmentId: 'apt-c1-conflict',
      appointmentCode: 'APT-202612-301',
      type: 'CANCELLED_CONFLICT',
      staffNotes: 'ทันตแพทย์ติดภารกิจฉุกเฉิน กรุณาเลือกวันนัดใหม่',
    });
  });
});
