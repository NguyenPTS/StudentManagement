import { AttendanceStatus } from "../models/attendance.model";
import { AuthUserPayload } from "../middlewares/auth.middleware";

export interface ScheduleSlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface AttendanceSummary {
  totalSessions: number;
  present: number;
  late: number;
  absent: number;
  excused: number;
  attendanceRate: number;
  absentRate: number;
  warning: boolean;
}

export const ABSENCE_WARNING_THRESHOLD_PERCENT = 20;

export const timeToMinutes = (hhmm: string): number => {
  const [hours, minutes] = hhmm.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return NaN;
  }
  return hours * 60 + minutes;
};

export const hasScheduleOverlap = (
  slotsA: ScheduleSlot[] = [],
  slotsB: ScheduleSlot[] = []
): boolean => {
  for (const a of slotsA) {
    const startA = timeToMinutes(a.startTime);
    const endA = timeToMinutes(a.endTime);
    if (Number.isNaN(startA) || Number.isNaN(endA)) continue;

    for (const b of slotsB) {
      if (a.dayOfWeek !== b.dayOfWeek) continue;
      const startB = timeToMinutes(b.startTime);
      const endB = timeToMinutes(b.endTime);
      if (Number.isNaN(startB) || Number.isNaN(endB)) continue;

      if (startA < endB && startB < endA) {
        return true;
      }
    }
  }
  return false;
};

export const summarizeAttendanceStatuses = (
  statuses: AttendanceStatus[]
): AttendanceSummary => {
  let present = 0;
  let late = 0;
  let absent = 0;
  let excused = 0;

  for (const status of statuses) {
    if (status === "present") present++;
    else if (status === "late") late++;
    else if (status === "absent") absent++;
    else if (status === "excused") excused++;
  }

  const totalSessions = statuses.length;
  if (totalSessions === 0) {
    return {
      totalSessions: 0,
      present: 0,
      late: 0,
      absent: 0,
      excused: 0,
      attendanceRate: 0,
      absentRate: 0,
      warning: false,
    };
  }

  const attendanceRate = Number((((present + late) / totalSessions) * 100).toFixed(2));
  const absentRate = Number(((absent / totalSessions) * 100).toFixed(2));

  return {
    totalSessions,
    present,
    late,
    absent,
    excused,
    attendanceRate,
    absentRate,
    warning: absentRate >= ABSENCE_WARNING_THRESHOLD_PERCENT,
  };
};

export const canManageClass = (
  classTeacherId: unknown,
  user?: AuthUserPayload
): boolean => {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.role !== "teacher") return false;
  return String(classTeacherId) === user.id;
};
