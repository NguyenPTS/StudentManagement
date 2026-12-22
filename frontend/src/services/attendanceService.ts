import axiosInstance from './axiosInstance';

export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';

export interface AttendanceRecordInput {
  studentId: string;
  status: AttendanceStatus;
  note?: string;
}

export interface AttendanceSession {
  _id: string;
  classId: string;
  date: string;
  markedBy?: { _id: string; name: string; email: string };
  records: {
    studentId:
      | string
      | { _id: string; name: string; mssv: string; email: string };
    status: AttendanceStatus;
    note?: string;
  }[];
}

export interface StudentAttendanceSummaryRow {
  studentId: string;
  mssv: string;
  name: string;
  email: string;
  totalSessions: number;
  present: number;
  late: number;
  absent: number;
  excused: number;
  attendanceRate: number;
  absentRate: number;
  warning: boolean;
}

export interface ClassAttendanceSummaryResponse {
  classId: string;
  totalSessions: number;
  overallAttendanceRate: number;
  warningCount: number;
  students: StudentAttendanceSummaryRow[];
}

const attendanceService = {
  getClassSessions: async (
    classId: string,
    date?: string
  ): Promise<AttendanceSession[]> => {
    const response = await axiosInstance.get(`/attendance/class/${classId}`, {
      params: date ? { date } : undefined,
    });
    return response.data?.data || [];
  },

  saveSession: async (
    classId: string,
    payload: { date: string; records: AttendanceRecordInput[] }
  ): Promise<AttendanceSession> => {
    const response = await axiosInstance.post(
      `/attendance/class/${classId}`,
      payload
    );
    return response.data;
  },

  getClassSummary: async (
    classId: string
  ): Promise<ClassAttendanceSummaryResponse> => {
    const response = await axiosInstance.get<ClassAttendanceSummaryResponse>(
      `/attendance/class/${classId}/summary`
    );
    return response.data;
  },
};

export default attendanceService;
