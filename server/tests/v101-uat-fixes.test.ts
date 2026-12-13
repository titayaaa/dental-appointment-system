import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { Role, AppointmentStatus, SlotStatus } from '@prisma/client';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import { generateToken } from '../src/utils/jwt';

describe('v1.0.1 Final Independent UAT Defect Fixes (Team maimuu Findings 2.2)', () => {
  const customerToken = generateToken({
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

  it('TEST-V101-01 (BR-03 Quota Edge Case): counts only upcoming active appointments (slotStart >= now)', async () => {
    const futureStart = new Date(Date.now() + 72 * 60 * 60 * 1000);
    const futureEnd = new Date(futureStart.getTime() + 30 * 60 * 1000);

    vi.spyOn(prisma.timeSlot, 'findUnique').mockResolvedValue({
      id: 'slot-future-1',
      status: SlotStatus.AVAILABLE,
      slotStart: futureStart,
      slotEnd: futureEnd,
      schedule: { dentistId: 'dentist-suda' },
    } as any);

    const countSpy = vi.spyOn(prisma.appointment, 'count').mockResolvedValue(1);

    vi.spyOn(prisma, '$transaction').mockImplementation(async (fn: any) => {
      const tx = {
        timeSlot: {
          findUnique: vi.fn().mockResolvedValue({ id: 'slot-future-1', status: SlotStatus.AVAILABLE }),
          update: vi.fn().mockResolvedValue({ id: 'slot-future-1', status: SlotStatus.BOOKED }),
        },
        appointment: {
          create: vi.fn().mockResolvedValue({
            id: 'apt-new-1',
            appointmentCode: 'APT-202612-901',
            customerId: 'usr-cust-1',
            dentistId: 'dentist-suda',
            timeSlotId: 'slot-future-1',
            serviceType: 'ขูดหินปูนและขัดฟัน',
            status: AppointmentStatus.PENDING_REVIEW,
          }),
        },
      };
      return fn(tx);
    });

    const res = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        dentistId: 'dentist-suda',
        timeSlotId: 'slot-future-1',
        serviceType: 'ขูดหินปูนและขัดฟัน',
      });

    expect(res.status).toBe(201);
    expect(countSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          customerId: 'usr-cust-1',
          timeSlot: expect.objectContaining({
            slotStart: expect.objectContaining({
              gte: expect.any(Date),
            }),
          }),
        }),
      })
    );
  });

  it('TEST-V101-02 (F-04 Staff Mark Completed): allows STAFF to transition CONFIRMED appointment to COMPLETED', async () => {
    vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
      id: 'apt-conf-1',
      appointmentCode: 'APT-202612-902',
      status: AppointmentStatus.CONFIRMED,
      timeSlotId: 'slot-past-1',
      staffNotes: null,
    } as any);

    const updateSpy = vi.spyOn(prisma.appointment, 'update').mockResolvedValue({
      id: 'apt-conf-1',
      appointmentCode: 'APT-202612-902',
      status: AppointmentStatus.COMPLETED,
      timeSlotId: 'slot-past-1',
      staffNotes: null,
    } as any);

    const res = await request(app)
      .patch('/api/admin/appointments/apt-conf-1/status')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ status: AppointmentStatus.COMPLETED });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.appointment.status).toBe(AppointmentStatus.COMPLETED);
    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'apt-conf-1' },
        data: expect.objectContaining({ status: AppointmentStatus.COMPLETED }),
      })
    );
  });

  it('TEST-V101-03 (F-04 Guard): rejects CUSTOMER (403) and blocks marking PENDING_REVIEW as COMPLETED (400)', async () => {
    const custRes = await request(app)
      .patch('/api/admin/appointments/apt-conf-1/status')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ status: AppointmentStatus.COMPLETED });

    expect(custRes.status).toBe(403);

    vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
      id: 'apt-pend-1',
      appointmentCode: 'APT-202612-903',
      status: AppointmentStatus.PENDING_REVIEW,
      timeSlotId: 'slot-1',
      staffNotes: null,
    } as any);

    const staffRes = await request(app)
      .patch('/api/admin/appointments/apt-pend-1/status')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ status: AppointmentStatus.COMPLETED });

    expect(staffRes.status).toBe(400);
    expect(staffRes.body.success).toBe(false);
  });
});
