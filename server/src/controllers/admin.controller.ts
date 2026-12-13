import { Response } from 'express';
import { Role, ScheduleStatus, SlotStatus, AppointmentStatus, Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { AuthenticatedRequest } from '../types/auth.types';

/**
 * POST /api/admin/schedules
 * Register dentist shift and automatically generate discrete 30-minute slots (FR-02)
 */
export async function createSchedule(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { dentistId, workDate, startTime, endTime } = req.body;

    if (!dentistId || !workDate || !startTime || !endTime) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: dentistId, workDate, startTime, and endTime are required',
      });
      return;
    }

    // Verify dentist exists
    const dentist = await prisma.dentist.findUnique({
      where: { id: dentistId },
    });

    if (!dentist) {
      res.status(404).json({
        success: false,
        error: 'Not Found: Dentist does not exist',
      });
      return;
    }

    const dateObj = new Date(workDate);
    if (isNaN(dateObj.getTime())) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: Invalid workDate format. Use YYYY-MM-DD',
      });
      return;
    }

    // Parse shift start and end times
    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);

    if (
      isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM) ||
      startH < 0 || startH > 23 || endH < 0 || endH > 23
    ) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: Invalid time format. Use HH:MM in 24-hour format',
      });
      return;
    }

    const shiftStart = new Date(dateObj);
    shiftStart.setHours(startH, startM, 0, 0);

    const shiftEnd = new Date(dateObj);
    shiftEnd.setHours(endH, endM, 0, 0);

    // Prevent creating schedules in the past
    if (shiftStart < new Date()) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: Cannot create duty schedules in the past',
      });
      return;
    }

    if (shiftEnd <= shiftStart) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: endTime must be strictly after startTime',
      });
      return;
    }

    // Generate discrete 30-minute time intervals
    const slotsToCreate: { slotStart: Date; slotEnd: Date; status: SlotStatus }[] = [];
    let current = new Date(shiftStart);

    while (current.getTime() + 30 * 60 * 1000 <= shiftEnd.getTime()) {
      const slotStart = new Date(current);
      const slotEnd = new Date(current.getTime() + 30 * 60 * 1000);

      slotsToCreate.push({
        slotStart,
        slotEnd,
        status: SlotStatus.AVAILABLE,
      });

      current = slotEnd;
    }

    if (slotsToCreate.length === 0) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: Time range must be at least 30 minutes long',
      });
      return;
    }

    // DEF-06 (FR-02, BR-01): Prevent duplicate or overlapping active schedules for the same dentist
    const overlappingSchedule = await prisma.dentistSchedule.findFirst({
      where: {
        dentistId,
        status: ScheduleStatus.ACTIVE,
        startTime: { lt: shiftEnd },
        endTime: { gt: shiftStart },
      },
    });

    if (overlappingSchedule) {
      res.status(409).json({
        success: false,
        error: 'Conflict: An overlapping or duplicate active schedule already exists for this dentist',
      });
      return;
    }

    // Execute atomic creation of schedule and associated slots
    const result = await prisma.$transaction(async (tx) => {
      const newSchedule = await tx.dentistSchedule.create({
        data: {
          dentistId,
          workDate: dateObj,
          startTime: shiftStart,
          endTime: shiftEnd,
          status: ScheduleStatus.ACTIVE,
        },
      });

      const slotsData = slotsToCreate.map((slot) => ({
        scheduleId: newSchedule.id,
        slotStart: slot.slotStart,
        slotEnd: slot.slotEnd,
        status: slot.status,
      }));

      await tx.timeSlot.createMany({
        data: slotsData,
      });

      return {
        schedule: newSchedule,
        generatedSlotsCount: slotsData.length,
      };
    });

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Error in createSchedule:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error: Unable to create schedule',
    });
  }
}

/**
 * GET /api/admin/schedules
 * Retrieve all registered schedules with dentists and slot counts (FR-02)
 */
export async function getSchedules(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const schedules = await prisma.dentistSchedule.findMany({
      include: {
        dentist: {
          select: {
            id: true,
            name: true,
            specialty: true,
          },
        },
        slots: {
          select: {
            id: true,
            slotStart: true,
            slotEnd: true,
            status: true,
          },
        },
      },
      orderBy: {
        workDate: 'asc',
      },
    });

    res.status(200).json({
      success: true,
      data: schedules,
    });
  } catch (error) {
    console.error('Error in getSchedules:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error: Unable to query schedules',
    });
  }
}

/**
 * GET /api/admin/appointments
 * Master appointment review list for clinic staff (FR-05, BR-05)
 */
export async function getAppointments(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { status, date } = req.query;

    const whereClause: Prisma.AppointmentWhereInput = {};

    if (status && status !== 'ALL') {
      whereClause.status = status as AppointmentStatus;
    }

    if (date) {
      const targetDate = new Date(date as string);
      if (!isNaN(targetDate.getTime())) {
        const startOfDay = new Date(targetDate);
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date(targetDate);
        endOfDay.setHours(23, 59, 59, 999);

        whereClause.timeSlot = {
          slotStart: {
            gte: startOfDay,
            lte: endOfDay,
          },
        };
      }
    }

    const appointments = await prisma.appointment.findMany({
      where: whereClause,
      include: {
        customer: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phoneNumber: true,
          },
        },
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
    console.error('Error in getAppointments:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error: Unable to query appointments',
    });
  }
}

/**
 * PATCH /api/admin/appointments/:id/status
 * Staff manages appointment state transitions and conflict slot release (FR-06, BR-06)
 */
export async function updateAppointmentStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { status, staffNotes } = req.body;

    if (
      !status ||
      ![AppointmentStatus.CONFIRMED, AppointmentStatus.CANCELLED_CONFLICT, AppointmentStatus.COMPLETED].includes(status)
    ) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: status must be either CONFIRMED or CANCELLED_CONFLICT (or COMPLETED)',
      });
      return;
    }

    const appointment = await prisma.appointment.findUnique({
      where: { id },
    });

    if (!appointment) {
      res.status(404).json({
        success: false,
        error: 'Not Found: Appointment record does not exist',
      });
      return;
    }

    // State transition guard
    if (
      appointment.status === AppointmentStatus.COMPLETED ||
      appointment.status === AppointmentStatus.CANCELLED_BY_CUSTOMER ||
      appointment.status === AppointmentStatus.CANCELLED_CONFLICT
    ) {
      res.status(400).json({
        success: false,
        error: 'Bad Request: Cannot alter appointment that is completed or already cancelled',
      });
      return;
    }

    // Sanitize staffNotes across all status transitions (DEF-08 review fix)
    const cleanNotes = typeof staffNotes === 'string' ? staffNotes.trim() : undefined;

    // Handle atomic status update & slot recycle (BR-06)
    if (status === AppointmentStatus.CANCELLED_CONFLICT) {
      // DEF-08 (FR-05): Require explicit non-empty staffNotes when cancelling due to conflict
      if (!cleanNotes) {
        res.status(400).json({
          success: false,
          error: 'Bad Request: staffNotes is required when cancelling an appointment due to conflict',
        });
        return;
      }

      const updatedAppointment = await prisma.$transaction(async (tx) => {
        const apt = await tx.appointment.update({
          where: { id },
          data: {
            status: AppointmentStatus.CANCELLED_CONFLICT,
            staffNotes: cleanNotes,
          },
        });

        // Crucial BR-06 rule: release timeSlot back to AVAILABLE
        await tx.timeSlot.update({
          where: { id: appointment.timeSlotId },
          data: { status: SlotStatus.AVAILABLE },
        });

        return apt;
      });

      res.status(200).json({
        success: true,
        data: {
          appointment: updatedAppointment,
          message: 'Appointment marked as CANCELLED_CONFLICT and time slot released back to AVAILABLE',
        },
      });
      return;
    }

    // Handle COMPLETED transition (only from CONFIRMED)
    if (status === AppointmentStatus.COMPLETED) {
      if (appointment.status !== AppointmentStatus.CONFIRMED) {
        res.status(400).json({
          success: false,
          error: 'Bad Request: Only CONFIRMED appointments can be marked as COMPLETED',
        });
        return;
      }

      const completedAppointment = await prisma.appointment.update({
        where: { id },
        data: {
          status: AppointmentStatus.COMPLETED,
          staffNotes: cleanNotes || appointment.staffNotes,
        },
      });

      res.status(200).json({
        success: true,
        data: {
          appointment: completedAppointment,
          message: 'Appointment marked as COMPLETED',
        },
      });
      return;
    }

    // Status is CONFIRMED
    const updatedAppointment = await prisma.appointment.update({
      where: { id },
      data: {
        status: AppointmentStatus.CONFIRMED,
        staffNotes: cleanNotes || appointment.staffNotes,
      },
    });

    res.status(200).json({
      success: true,
      data: {
        appointment: updatedAppointment,
        message: 'Appointment successfully confirmed',
      },
    });
  } catch (error) {
    console.error('Error in updateAppointmentStatus:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error: Unable to update appointment status',
    });
  }
}

/**
 * GET /api/admin/analytics
 * Sprint 3 F-08: Clinic appointment volume, status breakdown, cancellation rate, slot utilization & top services
 */
export async function getClinicAnalytics(_req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const [appointments, slots] = await Promise.all([
      prisma.appointment.findMany({
        select: { status: true, serviceType: true },
      }),
      prisma.timeSlot.findMany({
        select: { status: true },
      }),
    ]);

    const statusBreakdown: Record<string, number> = {
      PENDING_REVIEW: 0,
      CONFIRMED: 0,
      COMPLETED: 0,
      CANCELLED_CONFLICT: 0,
      CANCELLED_BY_CUSTOMER: 0,
    };

    const serviceCounts = new Map<string, number>();

    for (const apt of appointments) {
      statusBreakdown[apt.status] = (statusBreakdown[apt.status] || 0) + 1;
      if (apt.serviceType) {
        serviceCounts.set(apt.serviceType, (serviceCounts.get(apt.serviceType) || 0) + 1);
      }
    }

    const totalAppointments = appointments.length;
    const cancelledCount =
      (statusBreakdown.CANCELLED_CONFLICT || 0) + (statusBreakdown.CANCELLED_BY_CUSTOMER || 0);
    const cancellationRatePercent =
      totalAppointments === 0 ? 0 : Math.round((cancelledCount / totalAppointments) * 1000) / 10;

    const totalSlots = slots.length;
    const bookedSlots = slots.filter((s) => s.status === SlotStatus.BOOKED).length;
    const availableSlots = slots.filter((s) => s.status === SlotStatus.AVAILABLE).length;
    const utilizationRatePercent =
      totalSlots === 0 ? 0 : Math.round((bookedSlots / totalSlots) * 1000) / 10;

    const topServices = Array.from(serviceCounts.entries())
      .map(([serviceType, count]) => ({ serviceType, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    res.status(200).json({
      success: true,
      data: {
        totalAppointments,
        statusBreakdown,
        cancellationRatePercent,
        slotUtilization: {
          totalSlots,
          bookedSlots,
          availableSlots,
          utilizationRatePercent,
        },
        topServices,
      },
    });
  } catch (error) {
    console.error('Error in getClinicAnalytics:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error: Unable to compute clinic analytics',
    });
  }
}
