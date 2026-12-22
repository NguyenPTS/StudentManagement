import axiosInstance from './axiosInstance';

export interface DashboardAlert {
  id: string;
  type: 'absence_warning' | 'class_capacity';
  severity: 'error' | 'warning';
  title: string;
  description: string;
  link: string;
}

export interface DashboardOverviewResponse {
  kpis: {
    totalStudents: number;
    activeStudents: number;
    totalClasses: number;
    activeClasses: number;
    totalTeachers: number;
    overallAttendanceRate: number;
    averageGrade: number;
  };
  gradeDistribution: { label: string; count: number }[];
  classAttendance: {
    classId: string;
    code: string;
    name: string;
    attendanceRate: number;
    totalSessions: number;
  }[];
  alerts: DashboardAlert[];
}

const dashboardService = {
  getOverview: async (): Promise<DashboardOverviewResponse> => {
    const response = await axiosInstance.get<DashboardOverviewResponse>(
      '/dashboard/overview'
    );
    return response.data;
  },
};

export default dashboardService;
