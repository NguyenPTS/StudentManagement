import axiosInstance from './axiosInstance';
import type { AttendanceStatus } from './attendanceService';

export interface PortalSummaryResponse {
  student: {
    id: string;
    mssv: string;
    name: string;
    email: string;
    class: string;
    status: string;
  };
  totalClasses: number;
  gpa: number;
  overallAttendanceRate: number;
  totalAttendanceSessions: number;
  warningClasses: {
    classId: string;
    name: string;
    code: string;
    absentRate: number;
    attendanceRate: number;
    warning: boolean;
  }[];
}

export interface PortalScheduleItem {
  classId: string;
  className: string;
  classCode: string;
  subject: string;
  teacherName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface PortalScheduleResponse {
  classes: {
    id: string;
    name: string;
    code: string;
    subject: string;
    academicYear: string;
    semester: number;
    teacher?: { _id: string; name: string; email: string };
    schedule: { dayOfWeek: number; startTime: string; endTime: string }[];
  }[];
  weeklySchedule: PortalScheduleItem[];
}

export interface PortalGradesResponse {
  gpa: number;
  grades: {
    id: string;
    classId: {
      _id: string;
      name: string;
      code: string;
      subject: string;
      academicYear: string;
      semester: number;
    };
    assignments: {
      _id?: string;
      name: string;
      score: number;
      maxScore: number;
      weight: number;
    }[];
    finalGrade?: number;
  }[];
}

export interface PortalAttendanceResponse {
  overallAttendanceRate: number;
  classes: {
    classId: string;
    className: string;
    classCode: string;
    subject: string;
    summary: {
      totalSessions: number;
      present: number;
      late: number;
      absent: number;
      excused: number;
      attendanceRate: number;
      absentRate: number;
      warning: boolean;
    };
    sessions: {
      date: string;
      status: AttendanceStatus;
      note?: string;
    }[];
  }[];
}

const studentPortalService = {
  getSummary: async (): Promise<PortalSummaryResponse> => {
    const response = await axiosInstance.get<PortalSummaryResponse>(
      '/student-portal/summary'
    );
    return response.data;
  },

  getSchedule: async (): Promise<PortalScheduleResponse> => {
    const response = await axiosInstance.get<PortalScheduleResponse>(
      '/student-portal/schedule'
    );
    return response.data;
  },

  getGrades: async (): Promise<PortalGradesResponse> => {
    const response = await axiosInstance.get<PortalGradesResponse>(
      '/student-portal/grades'
    );
    return response.data;
  },

  getAttendance: async (): Promise<PortalAttendanceResponse> => {
    const response = await axiosInstance.get<PortalAttendanceResponse>(
      '/student-portal/attendance'
    );
    return response.data;
  },
};

export default studentPortalService;
