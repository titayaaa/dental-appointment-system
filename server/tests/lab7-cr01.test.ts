import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { Role, AppointmentStatus, SlotStatus } from '@prisma/client';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import { generateToken } from '../src/utils/jwt';

describe('Lab 7 CR-01: 24-Hour Advance Cutoff for Customer Appointment Cancellation (BR-06b)', () => {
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

  const staffUser = {
    id: 'usr-staff-1',
    email: 'staff@clinic.com',
    fullName: 'สมหญิง ผู้ช่วยทันตแพทย์',
    role: Role.STAFF,
  };

  const customer1Token = generateToken(customer1);
  const customer2Token = generateToken(customer2);
  const staffToken = generateToken(staffUser);

  const HOUR_MS = 60 * 60 * 1000;
  const MIN_MS = 60 * 1000;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('TEST-LAB7-CR01-01: allows customer self-cancellation when >= 24 hours remain (boundary +24h 05m)', async () => {
    const slotStart = new Date(Date.now() + 24 * HOUR_MS + 5 * MIN_MS);
    const slotEnd = new Date(slotStart.getTime() + 30 * MIN_MS);

    vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
      id: 'apt-cr01-valid',
      customerId: customer1.id,
      timeSlotId: 'slot-cr01-valid',
      status: AppointmentStatus.CONFIRMED,
      timeSlot: { id: 'slot-cr01-valid', slotStart, slotEnd, status: SlotStatus.BOOKED },
    } as any);

    const txSpy = vi.spyOn(prisma, '$transaction').mockResolvedValue([
      { id: 'apt-cr01-valid', status: AppointmentStatus.CANCELLED_BY_CUSTOMER },
      { id: 'slot-cr01-valid', status: SlotStatus.AVAILABLE },
    ] as any);

    const res = await request(app)
      .patch('/api/my-appointments/apt-cr01-valid/cancel')
      .set('Authorization', `Bearer ${customer1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(txSpy).toHaveBeenCalledTimes(1);
  });

  it('TEST-LAB7-CR01-02: rejects customer self-cancellation with 400 when < 24 hours remain (boundary +23h 59m)', async () => {
    const slotStart = new Date(Date.now() + 23 * HOUR_MS + 59 * MIN_MS);
    const slotEnd = new Date(slotStart.getTime() + 30 * MIN_MS);

    vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
      id: 'apt-cr01-too-close',
      customerId: customer1.id,
      timeSlotId: 'slot-cr01-too-close',
      status: AppointmentStatus.PENDING_REVIEW,
      timeSlot: { id: 'slot-cr01-too-close', slotStart, slotEnd, status: SlotStatus.BOOKED },
    } as any);

    const txSpy = vi.spyOn(prisma, '$transaction').mockResolvedValue([] as any);

    const res = await request(app)
      .patch('/api/my-appointments/apt-cr01-too-close/cancel')
      .set('Authorization', `Bearer ${customer1Token}`);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/24 hours/i);
    expect(txSpy).not.toHaveBeenCalled();
  });

  it('TEST-LAB7-CR01-03: rejects customer self-cancellation with 400 when slotStart is in the past (-1h)', async () => {
    const slotStart = new Date(Date.now() - 1 * HOUR_MS);
    const slotEnd = new Date(slotStart.getTime() + 30 * MIN_MS);

    vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
      id: 'apt-cr01-past',
      customerId: customer1.id,
      timeSlotId: 'slot-cr01-past',
      status: AppointmentStatus.CONFIRMED,
      timeSlot: { id: 'slot-cr01-past', slotStart, slotEnd, status: SlotStatus.BOOKED },
    } as any);

    const txSpy = vi.spyOn(prisma, '$transaction').mockResolvedValue([] as any);

    const res = await request(app)
      .patch('/api/my-appointments/apt-cr01-past/cancel')
      .set('Authorization', `Bearer ${customer1Token}`);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/24 hours/i);
    expect(txSpy).not.toHaveBeenCalled();
  });

  it('TEST-LAB7-CR01-04: preserves BR-04 ownership check (403) before 24-hour cutoff for non-owner on < 24h booking', async () => {
    const slotStart = new Date(Date.now() + 2 * HOUR_MS);
    const slotEnd = new Date(slotStart.getTime() + 30 * MIN_MS);

    vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
      id: 'apt-cr01-other-user',
      customerId: customer1.id,
      timeSlotId: 'slot-cr01-other',
      status: AppointmentStatus.CONFIRMED,
      timeSlot: { id: 'slot-cr01-other', slotStart, slotEnd, status: SlotStatus.BOOKED },
    } as any);

    const txSpy = vi.spyOn(prisma, '$transaction').mockResolvedValue([] as any);

    const res = await request(app)
      .patch('/api/my-appointments/apt-cr01-other-user/cancel')
      .set('Authorization', `Bearer ${customer2Token}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(txSpy).not.toHaveBeenCalled();
  });

  it('TEST-LAB7-CR01-05: preserves BR-05 staff override (CANCELLED_CONFLICT) on < 24h appointment with non-empty staffNotes', async () => {
    vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
      id: 'apt-cr01-staff-override',
      customerId: customer1.id,
      timeSlotId: 'slot-cr01-staff',
      status: AppointmentStatus.CONFIRMED,
      staffNotes: null,
    } as any);

    const txSpy = vi.spyOn(prisma, '$transaction').mockResolvedValue([
      {
        id: 'apt-cr01-staff-override',
        status: AppointmentStatus.CANCELLED_CONFLICT,
        staffNotes: 'Emergency dentist reassignment (<24h override)',
      },
      { id: 'slot-cr01-staff', status: SlotStatus.AVAILABLE },
    ] as any);

    const res = await request(app)
      .patch('/api/admin/appointments/apt-cr01-staff-override/status')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        status: AppointmentStatus.CANCELLED_CONFLICT,
        staffNotes: 'Emergency dentist reassignment (<24h override)',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(txSpy).toHaveBeenCalledTimes(1);
  });
});
