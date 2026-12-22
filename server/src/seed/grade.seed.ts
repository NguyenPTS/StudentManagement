import mongoose, { Document } from "mongoose";
import Grade from "../models/grade.model";
import { IStudent } from "../models/student.model";
import { Class, IClass } from "../models/class.model";
import { computeFinalGrade } from "../controllers/grade.controller";

type StudentDocument = Document<unknown, {}, IStudent> &
  IStudent & { _id: mongoose.Types.ObjectId };
type ClassDocument = Document<unknown, {}, IClass> &
  IClass & { _id: mongoose.Types.ObjectId };

// Deterministic bands so all 5 grade categories (Xuất sắc, Giỏi, Khá, TB, Yếu) are richly populated
const SCORE_PROFILES = [
  [9.5, 9.2, 9.6, 9.4], // Xuất sắc (~9.4)
  [8.8, 8.4, 8.6, 8.5], // Giỏi (~8.5)
  [8.0, 7.5, 7.8, 7.4], // Khá (~7.6)
  [7.0, 6.2, 6.5, 6.0], // Trung bình (~6.3)
  [5.5, 4.2, 4.8, 4.0], // Yếu (~4.4)
  [9.2, 9.0, 9.3, 9.1], // Xuất sắc (~9.1)
  [8.5, 8.2, 8.4, 8.1], // Giỏi (~8.2)
  [7.8, 7.2, 7.5, 7.1], // Khá (~7.3)
  [6.5, 5.8, 6.0, 5.5], // Trung bình (~5.8)
];

const clampScore = (val: number) =>
  Number(Math.min(10, Math.max(0, val)).toFixed(1));

export const seedGrades = async (
  students: StudentDocument[],
  classes: ClassDocument[]
) => {
  try {
    let totalGradesCreated = 0;

    for (let classIdx = 0; classIdx < classes.length; classIdx++) {
      const classItem = classes[classIdx];
      const gradeIds: mongoose.Types.ObjectId[] = [];

      for (let studentIdx = 0; studentIdx < students.length; studentIdx++) {
        const student = students[studentIdx];
        if (
          !classItem.students.some(
            (s) => s.toString() === student._id.toString()
          )
        ) {
          continue;
        }

        const base =
          SCORE_PROFILES[(studentIdx + classIdx * 2) % SCORE_PROFILES.length];
        const jitter = ((studentIdx * 7 + classIdx * 3) % 5 - 2) * 0.15;

        const assignments = [
          {
            name: "Chuyên cần & Bài tập",
            score: clampScore(base[0] + jitter),
            maxScore: 10,
            weight: 0.15,
          },
          {
            name: "Kiểm tra giữa kỳ",
            score: clampScore(base[1] - jitter),
            maxScore: 10,
            weight: 0.25,
          },
          {
            name: "Thực hành / Đồ án",
            score: clampScore(base[2] + jitter * 0.5),
            maxScore: 10,
            weight: 0.2,
          },
          {
            name: "Thi cuối kỳ",
            score: clampScore(base[3] + jitter),
            maxScore: 10,
            weight: 0.4,
          },
        ];

        const grade = await Grade.create({
          studentId: student._id,
          classId: classItem._id,
          assignments,
          finalGrade: computeFinalGrade(assignments),
        });
        gradeIds.push(grade._id as mongoose.Types.ObjectId);
        totalGradesCreated++;
      }

      await Class.findByIdAndUpdate(classItem._id, { grades: gradeIds });
    }

    console.log(
      `Seeded ${totalGradesCreated} grade records (4 weighted assignments each)`
    );
  } catch (error) {
    console.error("Error seeding grades:", error);
    throw error;
  }
};
