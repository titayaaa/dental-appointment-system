import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { Role, AppointmentStatus, SlotStatus } from '@prisma/client';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import { generateToken } from '../src/utils/jwt';

describe('Sprint 2 Feature F-06: Appointment Rescheduling Flow (PATCH /api/my-appointments/:id/reschedule)', () => {
  const customer1 = {
    id: 'usr-cust-1',
    email: 'customer1@test.com',
    fullName: 'สมศักดิ์ รักฟันดี',
    role: Role.CUSTOMER,
  };

  const customer2 = {
    id: 'usr-cust-2',
    email: 'customer2@test.com',
    fullName: 'วิภาดา ยิ้มสวย',
    role: Role.CUSTOMER,
  };

  const customer1Token = generateToken(customer1);
  const customer2Token = generateToken(customer2);

  const HOUR_MS = 60 * 60 * 1000;
  const MIN_MS = 60 * 1000;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('TEST-S2-F06-01: atomically releases old slot, locks new slot, preserves appointmentCode, and resets status to PENDING_REVIEW', async () => {
    const oldStart = new Date(Date.now() + 48 * HOUR_MS);
    const newStart = new Date(Date.now() + 72 * HOUR_MS);
    const newEnd = new Date(newStart.getTime() + 30 * MIN_MS);

    vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
      id: 'apt-resched-1',
      appointmentCode: 'APT-202612-001',
      customerId: customer1.id,
      dentistId: 'dentist-1',
      timeSlotId: 'slot-old',
      status: AppointmentStatus.CONFIRMED,
      timeSlot: { id: 'slot-old', slotStart: oldStart, status: SlotStatus.BOOKED },
    } as any);

    const targetSlot = {
      id: 'slot-new',
      slotStart: newStart,
      slotEnd: newEnd,
      status: SlotStatus.AVAILABLE,
      schedule: { dentistId: 'dentist-2' },
    };

    vi.spyOn(prisma.timeSlot, 'findUnique').mockResolvedValue(targetSlot as any);

    const updatedAppointment = {
      id: 'apt-resched-1',
      appointmentCode: 'APT-202612-001',
      customerId: customer1.id,
      dentistId: 'dentist-2',
      timeSlotId: 'slot-new',
      status: AppointmentStatus.PENDING_REVIEW,
      dentist: { id: 'dentist-2', name: 'ทพญ.นภา สดใส', specialty: 'ทันตกรรมจัดฟัน' },
      timeSlot: { id: 'slot-new', slotStart: newStart, slotEnd: newEnd, status: SlotStatus.BOOKED },
    };

    const txSpy = vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
      const mockTx = {
        timeSlot: {
          findUnique: vi.fn().mockResolvedValue(targetSlot),
          update: vi.fn().mockResolvedValue({}),
        },
        appointment: {
          update: vi.fn().mockResolvedValue(updatedAppointment),
        },
      };
      return callback(mockTx);
    });

    const res = await request(app)
      .patch('/api/my-appointments/apt-resched-1/reschedule')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ newTimeSlotId: 'slot-new' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.appointmentCode).toBe('APT-202612-001');
    expect(res.body.data.timeSlotId).toBe('slot-new');
    expect(res.body.data.dentistId).toBe('dentist-2');
    expect(res.body.data.status).toBe(AppointmentStatus.PENDING_REVIEW);
    expect(txSpy).toHaveBeenCalledTimes(1);
  });

  it('TEST-S2-F06-02: rejects rescheduling to an already BOOKED slot with 409 Conflict (BR-01)', async () => {
    const oldStart = new Date(Date.now() + 48 * HOUR_MS);
    const newStart = new Date(Date.now() + 72 * HOUR_MS);

    vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
      id: 'apt-resched-2',
      customerId: customer1.id,
      timeSlotId: 'slot-old',
      status: AppointmentStatus.CONFIRMED,
      timeSlot: { id: 'slot-old', slotStart: oldStart, status: SlotStatus.BOOKED },
    } as any);

    vi.spyOn(prisma.timeSlot, 'findUnique').mockResolvedValue({
      id: 'slot-taken',
      slotStart: newStart,
      status: SlotStatus.BOOKED,
      schedule: { dentistId: 'dentist-1' },
    } as any);

    const txSpy = vi.spyOn(prisma, '$transaction');

    const res = await request(app)
      .patch('/api/my-appointments/apt-resched-2/reschedule')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ newTimeSlotId: 'slot-taken' });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/no longer available|conflict/i);
    expect(txSpy).not.toHaveBeenCalled();
  });

  it('TEST-S2-F06-03: rejects rescheduling to a past time slot with 400 Bad Request (BR-02)', async () => {
    const oldStart = new Date(Date.now() + 48 * HOUR_MS);
    const pastStart = new Date(Date.now() - 2 * HOUR_MS);

    vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
      id: 'apt-resched-3',
      customerId: customer1.id,
      timeSlotId: 'slot-old',
      status: AppointmentStatus.CONFIRMED,
      timeSlot: { id: 'slot-old', slotStart: oldStart, status: SlotStatus.BOOKED },
    } as any);

    vi.spyOn(prisma.timeSlot, 'findUnique').mockResolvedValue({
      id: 'slot-past',
      slotStart: pastStart,
      status: SlotStatus.AVAILABLE,
      schedule: { dentistId: 'dentist-1' },
    } as any);

    const txSpy = vi.spyOn(prisma, '$transaction');

    const res = await request(app)
      .patch('/api/my-appointments/apt-resched-3/reschedule')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ newTimeSlotId: 'slot-past' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/past/i);
    expect(txSpy).not.toHaveBeenCalled();
  });

  it('TEST-S2-F06-04: rejects rescheduling when current appointment is within 24 hours (BR-06b)', async () => {
    const soonStart = new Date(Date.now() + 12 * HOUR_MS);

    vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
      id: 'apt-resched-4',
      customerId: customer1.id,
      timeSlotId: 'slot-old',
      status: AppointmentStatus.CONFIRMED,
      timeSlot: { id: 'slot-old', slotStart: soonStart, status: SlotStatus.BOOKED },
    } as any);

    const txSpy = vi.spyOn(prisma, '$transaction');

    const res = await request(app)
      .patch('/api/my-appointments/apt-resched-4/reschedule')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ newTimeSlotId: 'slot-new' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/24 hours/i);
    expect(txSpy).not.toHaveBeenCalled();
  });

  it('TEST-S2-F06-05: rejects non-owner customer with 403 Forbidden (BR-04)', async () => {
    vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
      id: 'apt-resched-5',
      customerId: customer1.id,
      timeSlotId: 'slot-old',
      status: AppointmentStatus.CONFIRMED,
      timeSlot: { id: 'slot-old', slotStart: new Date(Date.now() + 48 * HOUR_MS), status: SlotStatus.BOOKED },
    } as any);

    const txSpy = vi.spyOn(prisma, '$transaction');

    const res = await request(app)
      .patch('/api/my-appointments/apt-resched-5/reschedule')
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({ newTimeSlotId: 'slot-new' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(txSpy).not.toHaveBeenCalled();
  });

  it('TEST-S2-F06-06: rejects missing or identical newTimeSlotId with 400 Bad Request', async () => {
    const resMissing = await request(app)
      .patch('/api/my-appointments/apt-resched-6/reschedule')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({});

    expect(resMissing.status).toBe(400);
    expect(resMissing.body.success).toBe(false);

    vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
      id: 'apt-resched-6',
      customerId: customer1.id,
      timeSlotId: 'slot-same',
      status: AppointmentStatus.CONFIRMED,
      timeSlot: { id: 'slot-same', slotStart: new Date(Date.now() + 48 * HOUR_MS), status: SlotStatus.BOOKED },
    } as any);

    const resSame = await request(app)
      .patch('/api/my-appointments/apt-resched-6/reschedule')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ newTimeSlotId: 'slot-same' });

    expect(resSame.status).toBe(400);
    expect(resSame.body.success).toBe(false);
    expect(resSame.body.error).toMatch(/different/i);
  });
});
