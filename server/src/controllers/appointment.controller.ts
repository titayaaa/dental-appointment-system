import { Request, Response } from 'express';
import { Role, SlotStatus, AppointmentStatus, Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { AuthenticatedRequest } from '../types/auth.types';

/**
 * Generate unique appointment code like APT-202611-001
 */
function generateAppointmentCode(): string {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(100 + Math.random() * 900);
  return `APT-${timestamp}-${random}`;
}

/**
 * GET /api/dentists
 * Sprint 2 F-07: Query active dentists with optional specialty & search filtering plus upcoming available slot counts
 */
export async function getDentists(req: Request, res: Response): Promise<void> {
  try {
    const specialtyFilter = typeof req.query.specialty === 'string' ? req.query.specialty.trim().toLowerCase() : '';
    const searchFilter = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const now = new Date();

    const dentists = await prisma.dentist.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        specialty: true,
        isActive: true,
        schedules: {
          where: { status: 'ACTIVE' },
          select: {
            slots: {
              where: {
                status: SlotStatus.AVAILABLE,
                slotStart: { gt: now },
              },
              select: { id: true },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    const specialties = Array.from(new Set(dentists.map((d) => d.specialty).filter(Boolean)));

    const enriched = dentists.map((d: any) => {
      const availableSlotCount = Array.isArray(d.schedules)
        ? d.schedules.reduce((sum: number, sch: any) => sum + (Array.isArray(sch.slots) ? sch.slots.length : 0), 0)
        : 0;
      return {
        id: d.id,
        name: d.name,
        specialty: d.specialty,
        isActive: d.isActive ?? true,
        availableSlotCount,
      };
    });

    const filtered = enriched.filter((d) => {
      const matchesSpecialty = !specialtyFilter || d.specialty.toLowerCase().includes(specialtyFilter);
      const matchesSearch =
        !searchFilter ||
        d.name.toLowerCase().includes(searchFilter) ||
        d.specialty.toLowerCase().includes(searchFilter);
      return matchesSpecialty && matchesSearch;
    });

    res.status(200).json({
      success: true,
      data: filtered,
      meta: {
        total: filtered.length,
        specialties,
      },
    });
  } catch (error) {
    console.error('Error in getDentists:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error: Unable to query dentists',
    });
  }
}

/**
 * GET /api/slots/available
 * Query future unreserved slots for a specific dentist and date
 */
export async function getAvailableSlots(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { dentistId, date } = req.query;

    if (!dentistId || !date) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: Both dentistId and date are required query parameters',
      });
      return;
    }

    const targetDate = new Date(date as string);
    if (isNaN(targetDate.getTime())) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: Invalid date format. Use YYYY-MM-DD',
      });
      return;
    }

    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const now = new Date();

    const slots = await prisma.timeSlot.findMany({
      where: {
        status: SlotStatus.AVAILABLE,
        slotStart: {
          gt: now, // BR-02: Strictly future slots
          gte: startOfDay,
          lte: endOfDay,
        },
        schedule: {
          dentistId: dentistId as string,
        },
      },
      include: {
        schedule: {
          include: {
            dentist: {
              select: {
                id: true,
                name: true,
                specialty: true,
              },
            },
          },
        },
      },
      orderBy: {
        slotStart: 'asc',
      },
    });

    res.status(200).json({
      success: true,
      data: slots,
    });
  } catch (error) {
    console.error('Error in getAvailableSlots:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error: Unable to query available slots',
    });
  }
}

/**
 * POST /api/appointments
 * Atomically reserve a slot and create an appointment (BR-01, BR-02, BR-03)
 */
export async function bookAppointment(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized: User authentication required',
      });
      return;
    }

    // Role Guard: Only CUSTOMER can book appointments
    if (req.user.role !== Role.CUSTOMER) {
      res.status(403).json({
        success: false,
        error: 'Forbidden: Only customers can book appointments',
      });
      return;
    }

    const { dentistId, timeSlotId, serviceType, reasonForVisit } = req.body;

    if (!dentistId || !timeSlotId || !serviceType) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: dentistId, timeSlotId, and serviceType are required',
      });
      return;
    }

    // 1. Check slot existence, current status, and dentist ownership
    const targetSlot = await prisma.timeSlot.findUnique({
      where: { id: timeSlotId },
      include: { schedule: true },
    });

    if (!targetSlot) {
      res.status(404).json({
        success: false,
        error: 'Not Found: Target time slot does not exist',
      });
      return;
    }

    // Data Integrity Guard: Ensure the slot belongs to the requested dentist
    if (targetSlot.schedule && targetSlot.schedule.dentistId !== dentistId) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: Target time slot does not belong to the specified dentist',
      });
      return;
    }

    // BR-02: Reject slots in the past
    const now = new Date();
    if (new Date(targetSlot.slotStart) <= now) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: Cannot reserve slots in the past',
      });
      return;
    }

    // BR-01: Reject if slot is already booked
    if (targetSlot.status !== SlotStatus.AVAILABLE) {
      res.status(409).json({
        success: false,
        error: 'Conflict: This time slot is no longer available. Please select another slot.',
      });
      return;
    }

    // BR-03: Check active booking quota (max 2 upcoming active appointments; exclude past slots)
    const activeBookingsCount = await prisma.appointment.count({
      where: {
        customerId: req.user.id,
        status: {
          in: [AppointmentStatus.PENDING_REVIEW, AppointmentStatus.CONFIRMED],
        },
        timeSlot: {
          slotStart: {
            gte: now,
          },
        },
      },
    });

    if (activeBookingsCount >= 2) {
      res.status(403).json({
        success: false,
        error: 'Forbidden: Booking limit reached: Max 2 active appointments allowed.',
      });
      return;
    }

    // 2. Execute Atomic Transaction (Lock -> Book Slot -> Create Appointment)
    const newAppointment = await prisma.$transaction(async (tx) => {
      // Re-verify slot availability inside transaction
      const currentSlot = await tx.timeSlot.findUnique({
        where: { id: timeSlotId },
      });

      if (!currentSlot || currentSlot.status !== SlotStatus.AVAILABLE) {
        throw new Error('CONCURRENCY_CONFLICT');
      }

      // Mark slot as BOOKED
      await tx.timeSlot.update({
        where: { id: timeSlotId },
        data: { status: SlotStatus.BOOKED },
      });

      // Create appointment record
      const appointment = await tx.appointment.create({
        data: {
          appointmentCode: generateAppointmentCode(),
          customerId: req.user!.id,
          dentistId,
          timeSlotId,
          serviceType,
          reasonForVisit: reasonForVisit || null,
          status: AppointmentStatus.PENDING_REVIEW,
        },
      });

      return appointment;
    });

    res.status(201).json({
      success: true,
      data: newAppointment,
    });
  } catch (error: any) {
    if (
      error.message === 'CONCURRENCY_CONFLICT' ||
      error.code === 'P2002' ||
      (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
    ) {
      res.status(409).json({
        success: false,
        error: 'Conflict: This time slot is no longer available. Please select another slot.',
      });
      return;
    }

    console.error('Error in bookAppointment:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error: Unable to complete appointment booking',
    });
  }
}

/**
 * GET /api/my-appointments
 * Retrieve personal appointments for authenticated customer (BR-04 Data Privacy)
 */
export async function getMyAppointments(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized: User authentication required',
      });
      return;
    }

    const appointments = await prisma.appointment.findMany({
      where: {
        customerId: req.user.id, // Strictly isolated to current user
      },
      include: {
        dentist: {
          select: {
            id: true,
            name: true,
            specialty: true,
          },
        },
        timeSlot: {
          select: {
            id: true,
            slotStart: true,
            slotEnd: true,
            status: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.status(200).json({
      success: true,
      data: appointments,
    });
  } catch (error) {
    console.error('Error in getMyAppointments:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error: Unable to retrieve appointments',
    });
  }
}

/**
 * PATCH /api/my-appointments/:id/cancel
 * Patient cancels their own appointment, releasing the time slot back to AVAILABLE (BR-06)
 */
export async function cancelMyAppointment(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized: User authentication required',
      });
      return;
    }

    const { id } = req.params;

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        timeSlot: true,
      },
    });

    if (!appointment) {
      res.status(404).json({
        success: false,
        error: 'Not Found: Appointment record does not exist',
      });
      return;
    }

    // Data Privacy: Customer can only cancel their own appointment
    if (appointment.customerId !== req.user.id) {
      res.status(403).json({
        success: false,
        error: 'Forbidden: You are not authorized to cancel this appointment',
      });
      return;
    }

    // State Transition Guard: Cannot cancel appointment that is already completed or cancelled
    if (
      appointment.status !== AppointmentStatus.PENDING_REVIEW &&
      appointment.status !== AppointmentStatus.CONFIRMED
    ) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: Cannot cancel an appointment that is already completed or cancelled',
      });
      return;
    }

    // Lab 7 CR-01 (BR-06b): Customer self-cancellation requires at least 24 hours advance notice
    const CANCELLATION_CUTOFF_MS = 24 * 60 * 60 * 1000;
    if (
      !appointment.timeSlot ||
      new Date(appointment.timeSlot.slotStart).getTime() - Date.now() < CANCELLATION_CUTOFF_MS
    ) {
      res.status(400).json({
        success: false,
        error:
          'Bad Request: Appointments can only be cancelled at least 24 hours before the scheduled start time. Please contact clinic staff.',
      });
      return;
    }

    // Atomic cancellation & slot release
    await prisma.$transaction([
      prisma.appointment.update({
        where: { id },
        data: { status: AppointmentStatus.CANCELLED_BY_CUSTOMER },
      }),
      prisma.timeSlot.update({
        where: { id: appointment.timeSlotId },
        data: { status: SlotStatus.AVAILABLE },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        message: 'Appointment cancelled successfully. Time slot has been released.',
      },
    });
  } catch (error) {
    console.error('Error in cancelMyAppointment:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error: Unable to cancel appointment',
    });
  }
}

/**
 * PATCH /api/my-appointments/:id/reschedule
 * Sprint 2 F-06: Atomically reschedule an active customer appointment (>= 24h ahead) to another AVAILABLE future slot.
 */
export async function rescheduleMyAppointment(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized: User authentication required',
      });
      return;
    }

    const { id } = req.params;
    const { newTimeSlotId } = req.body || {};

    if (!newTimeSlotId || typeof newTimeSlotId !== 'string') {
      res.status(400).json({
        success: false,
        error: 'Bad Request: newTimeSlotId is required',
      });
      return;
    }

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: { timeSlot: true },
    });

    if (!appointment) {
      res.status(404).json({
        success: false,
        error: 'Not Found: Appointment record does not exist',
      });
      return;
    }

    // BR-04: Ownership check precedes status & time checks
    if (appointment.customerId !== req.user.id) {
      res.status(403).json({
        success: false,
        error: 'Forbidden: You are not authorized to reschedule this appointment',
      });
      return;
    }

    // State transition guard
    if (
      appointment.status !== AppointmentStatus.PENDING_REVIEW &&
      appointment.status !== AppointmentStatus.CONFIRMED
    ) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: Cannot reschedule an appointment that is already completed or cancelled',
      });
      return;
    }

    // BR-06b: 24-hour advance cutoff on current appointment
    const RESCHEDULE_CUTOFF_MS = 24 * 60 * 60 * 1000;
    if (
      !appointment.timeSlot ||
      new Date(appointment.timeSlot.slotStart).getTime() - Date.now() < RESCHEDULE_CUTOFF_MS
    ) {
      res.status(400).json({
        success: false,
        error:
          'Bad Request: Appointments can only be rescheduled at least 24 hours before the scheduled start time. Please contact clinic staff.',
      });
      return;
    }

    if (newTimeSlotId === appointment.timeSlotId) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: New time slot must be different from the current time slot',
      });
      return;
    }

    // Validate target slot before transaction
    const targetSlot = await prisma.timeSlot.findUnique({
      where: { id: newTimeSlotId },
      include: { schedule: true },
    });

    if (!targetSlot) {
      res.status(404).json({
        success: false,
        error: 'Not Found: Target time slot does not exist',
      });
      return;
    }

    // BR-02: Target slot must be in the future
    if (new Date(targetSlot.slotStart).getTime() <= Date.now()) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: Cannot reschedule to a time slot in the past',
      });
      return;
    }

    // BR-01: Target slot must be AVAILABLE
    if (targetSlot.status !== SlotStatus.AVAILABLE) {
      res.status(409).json({
        success: false,
        error: 'Conflict: The selected time slot is no longer available',
      });
      return;
    }

    // Atomic slot swap: release old slot -> lock new slot -> update appointment
    const updatedAppointment = await prisma.$transaction(async (tx) => {
      const freshTarget = await tx.timeSlot.findUnique({
        where: { id: newTimeSlotId },
        include: { schedule: true },
      });

      if (!freshTarget || freshTarget.status !== SlotStatus.AVAILABLE) {
        throw new Error('CONCURRENCY_CONFLICT');
      }

      await tx.timeSlot.update({
        where: { id: appointment.timeSlotId },
        data: { status: SlotStatus.AVAILABLE },
      });

      await tx.timeSlot.update({
        where: { id: newTimeSlotId },
        data: { status: SlotStatus.BOOKED },
      });

      return tx.appointment.update({
        where: { id },
        data: {
          timeSlotId: newTimeSlotId,
          dentistId: freshTarget.schedule?.dentistId || appointment.dentistId,
          status: AppointmentStatus.PENDING_REVIEW,
        },
        include: {
          dentist: { select: { id: true, name: true, specialty: true } },
          timeSlot: { select: { id: true, slotStart: true, slotEnd: true, status: true } },
        },
      });
    });

    res.status(200).json({
      success: true,
      data: updatedAppointment,
    });
  } catch (error: any) {
    if (
      error.message === 'CONCURRENCY_CONFLICT' ||
      error.code === 'P2002' ||
      (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
    ) {
      res.status(409).json({
        success: false,
        error: 'Conflict: The selected time slot is no longer available',
      });
      return;
    }

    console.error('Error in rescheduleMyAppointment:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error: Unable to reschedule appointment',
    });
  }
}

/**
 * GET /api/my-appointments/reminders
 * Sprint 3 Feature F-09: Automated In-App Reminders & Notices (Customer-only, BR-04 owner-scoped)
 * 1. Upcoming active appointments (CONFIRMED or PENDING_REVIEW) within (now, now + 48h]
 * 2. Recent status-change notices (CONFIRMED or CANCELLED_CONFLICT) updated within past 7 days
 */
export async function getMyAppointmentReminders(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Unauthorized: Authentication required' });
      return;
    }

    const nowMs = Date.now();
    const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;
    const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

    const appointments = await prisma.appointment.findMany({
      where: { customerId: req.user.id },
      include: {
        dentist: { select: { id: true, name: true, specialty: true } },
        timeSlot: { select: { id: true, slotStart: true, slotEnd: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const reminders: Array<{
      appointmentId: string;
      appointmentCode: string;
      type: 'UPCOMING_48H' | 'CANCELLED_CONFLICT' | 'CONFIRMED_NOTICE';
      hoursUntilStart?: number;
      slotStart?: string;
      dentistName?: string;
      serviceType?: string;
      staffNotes?: string | null;
      message: string;
    }> = [];

    let upcomingCount = 0;

    for (const apt of appointments) {
      // Defense-in-depth BR-04 isolation guard
      if (apt.customerId !== req.user.id) continue;

      const dentistName = apt.dentist?.name || 'ทันตแพทย์';
      const slotStartMs = apt.timeSlot?.slotStart ? new Date(apt.timeSlot.slotStart).getTime() : null;
      const updatedMs = apt.updatedAt ? new Date(apt.updatedAt).getTime() : 0;

      const isActive =
        apt.status === AppointmentStatus.CONFIRMED ||
        apt.status === AppointmentStatus.PENDING_REVIEW;

      if (isActive && slotStartMs !== null) {
        const diffMs = slotStartMs - nowMs;
        if (diffMs > 0 && diffMs <= FORTY_EIGHT_HOURS_MS) {
          const hoursUntilStart = Math.max(1, Math.round(diffMs / (60 * 60 * 1000)));
          upcomingCount += 1;
          reminders.push({
            appointmentId: apt.id,
            appointmentCode: apt.appointmentCode,
            type: 'UPCOMING_48H',
            hoursUntilStart,
            slotStart: new Date(slotStartMs).toISOString(),
            dentistName,
            serviceType: apt.serviceType,
            message: `Upcoming dental visit with ${dentistName} in ${hoursUntilStart} hours`,
          });
          continue;
        }
      }

      // Recent status-change notices within past 7 days
      if (
        apt.status === AppointmentStatus.CANCELLED_CONFLICT &&
        updatedMs > 0 &&
        nowMs - updatedMs <= SEVEN_DAYS_MS
      ) {
        reminders.push({
          appointmentId: apt.id,
          appointmentCode: apt.appointmentCode,
          type: 'CANCELLED_CONFLICT',
          slotStart: slotStartMs ? new Date(slotStartMs).toISOString() : undefined,
          dentistName,
          serviceType: apt.serviceType,
          staffNotes: apt.staffNotes ?? null,
          message: apt.staffNotes
            ? `Appointment ${apt.appointmentCode} was cancelled by clinic: ${apt.staffNotes}`
            : `Appointment ${apt.appointmentCode} was cancelled due to schedule conflict.`,
        });
      }
    }

    res.status(200).json({
      success: true,
      data: {
        upcomingCount,
        reminders,
      },
    });
  } catch (error) {
    console.error('Error in getMyAppointmentReminders:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error: Unable to fetch appointment reminders',
    });
  }
}

