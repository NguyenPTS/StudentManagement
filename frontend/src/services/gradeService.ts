import axiosInstance from './axiosInstance';

export interface GradeAssignment {
  _id?: string;
  name: string;
  score: number;
  maxScore: number;
  weight: number;
}

export interface GradeRecord {
  id: string;
  studentId:
    | string
    | {
        _id: string;
        name: string;
        email: string;
        mssv: string;
      };
  classId: string;
  assignments: GradeAssignment[];
  finalGrade?: number;
}

export interface GradeStatistics {
  totalStudents: number;
  activeStudents: number;
  averageGrade: number;
  excellentCount: number;
  goodCount: number;
  aboveAverageCount: number;
  averageCount: number;
  belowAverageCount: number;
}

export interface SaveGradePayload {
  studentId: string;
  classId: string;
  assignments: GradeAssignment[];
}

const gradeService = {
  getClassGrades: async (classId: string): Promise<GradeRecord[]> => {
    const response = await axiosInstance.get(`/grades/class/${classId}`);
    const list = Array.isArray(response.data) ? response.data : response.data?.data || [];
    return list.map((g: any) => ({ ...g, id: g.id || g._id }));
  },

  getClassStatistics: async (classId: string): Promise<GradeStatistics> => {
    const response = await axiosInstance.get<GradeStatistics>(
      `/grades/class/${classId}/statistics`
    );
    return response.data;
  },

  saveGrade: async (payload: SaveGradePayload): Promise<GradeRecord> => {
    const response = await axiosInstance.post('/grades', payload);
    return { ...response.data, id: response.data.id || response.data._id };
  },

  deleteGrade: async (studentId: string, classId: string): Promise<void> => {
    await axiosInstance.delete(`/grades/student/${studentId}/class/${classId}`);
  },
};

export default gradeService;
