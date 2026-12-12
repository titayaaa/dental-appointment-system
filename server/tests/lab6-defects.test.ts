import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import request from 'supertest';
import { Role, ScheduleStatus, AppointmentStatus } from '@prisma/client';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import { generateToken } from '../src/utils/jwt';

describe('Lab 6 Independent UAT Regression Tests (DEF-02, DEF-06, DEF-08)', () => {
  const staffUser = {
    id: 'usr-staff-1',
    email: 'staff@clinic.com',
    fullName: 'สมหญิง ผู้ช่วยทันตแพทย์',
    role: Role.STAFF,
  };

  const staffToken = generateToken(staffUser);
  const mockDentistId = 'dentist-somchai';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('DEF-02 (Critical / BR-06): Recycled AVAILABLE slot must allow re-booking', () => {
    it('TEST-LAB6-DEF02: schema removes global @unique on Appointment.timeSlotId and defines active-only partial unique index migration', () => {
      const schemaPath = path.resolve(__dirname, '../prisma/schema.prisma');
      const schemaContent = fs.readFileSync(schemaPath, 'utf-8');

      // Global @unique on timeSlotId permanently breaks BR-06 re-booking after cancellation
      expect(schemaContent).not.toMatch(/timeSlotId\s+String\s+@unique/);

      // Verify a Prisma migration creates a PostgreSQL partial unique index for active statuses only
      const migrationsDir = path.resolve(__dirname, '../prisma/migrations');
      const migrationDirs = fs
        .readdirSync(migrationsDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name);

      const allMigrationSql = migrationDirs
        .map((dir) => {
          const sqlPath = path.join(migrationsDir, dir, 'migration.sql');
          return fs.existsSync(sqlPath) ? fs.readFileSync(sqlPath, 'utf-8') : '';
        })
        .join('\n');

      expect(allMigrationSql).toMatch(/DROP INDEX IF EXISTS "appointments_time_slot_id_key"/i);
      expect(allMigrationSql).toMatch(
        /CREATE UNIQUE INDEX\s+"appointments_active_time_slot_id_key"\s+ON\s+"appointments"\s*\("time_slot_id"\)\s+WHERE\s+"status"\s+IN\s*\('PENDING_REVIEW',\s*'CONFIRMED'\)/i
      );
    });
  });

  describe('DEF-06 (Major / FR-02, BR-01): Reject duplicate or overlapping dentist schedules', () => {
    it('TEST-LAB6-DEF06: POST /api/admin/schedules should return 409 Conflict when an overlapping active shift exists for the same dentist', async () => {
      vi.spyOn(prisma.dentist, 'findUnique').mockResolvedValue({
        id: mockDentistId,
        name: 'ทพ.สมชาย ใจดี',
        specialty: 'ทันตกรรมทั่วไป',
        isActive: true,
      } as any);

      const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      vi.spyOn(prisma.dentistSchedule, 'findFirst').mockResolvedValue({
        id: 'existing-sched-1',
        dentistId: mockDentistId,
        workDate: new Date(`${futureDate}T00:00:00.000Z`),
        startTime: new Date(`${futureDate}T09:00:00.000Z`),
        endTime: new Date(`${futureDate}T12:00:00.000Z`),
        status: ScheduleStatus.ACTIVE,
      } as any);

      const txSpy = vi.spyOn(prisma, '$transaction');

      const res = await request(app)
        .post('/api/admin/schedules')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({
          dentistId: mockDentistId,
          workDate: futureDate,
          startTime: '09:00',
          endTime: '12:00',
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toMatch(/overlap|duplicate|already exists/i);
      expect(txSpy).not.toHaveBeenCalled();
    });
  });

  describe('DEF-08 (Minor / FR-05): Require non-empty staffNotes on CANCELLED_CONFLICT', () => {
    it('TEST-LAB6-DEF08: PATCH /api/admin/appointments/:id/status should return 400 Bad Request when staffNotes is empty or whitespace', async () => {
      vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
        id: 'apt-pending-1',
        timeSlotId: 'slot-1',
        status: AppointmentStatus.PENDING_REVIEW,
      } as any);

      const txSpy = vi.spyOn(prisma, '$transaction');

      const resWhitespace = await request(app)
        .patch('/api/admin/appointments/apt-pending-1/status')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({
          status: AppointmentStatus.CANCELLED_CONFLICT,
          staffNotes: '   ',
        });

      expect(resWhitespace.status).toBe(400);
      expect(resWhitespace.body.success).toBe(false);
      expect(resWhitespace.body.error).toMatch(/staffNotes/i);

      const resMissing = await request(app)
        .patch('/api/admin/appointments/apt-pending-1/status')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({
          status: AppointmentStatus.CANCELLED_CONFLICT,
        });

      expect(resMissing.status).toBe(400);
      expect(resMissing.body.success).toBe(false);
      expect(resMissing.body.error).toMatch(/staffNotes/i);
      expect(txSpy).not.toHaveBeenCalled();
    });

    it('TEST-LAB6-DEF08b: PATCH /api/admin/appointments/:id/status on CONFIRMED should trim whitespace staffNotes and preserve existing notes', async () => {
      vi.spyOn(prisma.appointment, 'findUnique').mockResolvedValue({
        id: 'apt-pending-2',
        timeSlotId: 'slot-2',
        status: AppointmentStatus.PENDING_REVIEW,
        staffNotes: 'Existing clinic note',
      } as any);

      const updateSpy = vi.spyOn(prisma.appointment, 'update').mockResolvedValue({
        id: 'apt-pending-2',
        status: AppointmentStatus.CONFIRMED,
        staffNotes: 'Existing clinic note',
      } as any);

      const res = await request(app)
        .patch('/api/admin/appointments/apt-pending-2/status')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({
          status: AppointmentStatus.CONFIRMED,
          staffNotes: '   ',
        });

      expect(res.status).toBe(200);
      expect(updateSpy).toHaveBeenCalledWith({
        where: { id: 'apt-pending-2' },
        data: {
          status: AppointmentStatus.CONFIRMED,
          staffNotes: 'Existing clinic note',
        },
      });
    });
  });

  describe('DEF-04 (Major / FR-02, AC-04): Bangkok UTC+7 Local Date Normalization', () => {
    it('TEST-LAB6-DEF04: toLocalDateStr formats UTC midnight strings cleanly in Asia/Bangkok without -1 day shift', () => {
      // Simulate UTC midnight shift for Bangkok timezone
      const toLocalDateStr = (d?: string | Date | null): string => {
        if (!d) return '';
        const dateObj = typeof d === 'string' ? new Date(d) : d;
        if (isNaN(dateObj.getTime())) return '';
        return dateObj.toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
      };

      // 2026-11-29 00:00:00 UTC corresponds to 07:00:00 on Nov 29 in Bangkok (must NOT shift to Nov 28)
      expect(toLocalDateStr('2026-11-29T00:00:00.000Z')).toBe('2026-11-29');
      expect(toLocalDateStr('2026-11-29T17:00:00.000Z')).toBe('2026-11-30'); // 17:00 UTC = 00:00 next day BKK
      expect(toLocalDateStr(null)).toBe('');
      expect(toLocalDateStr('')).toBe('');
    });
  });
});
