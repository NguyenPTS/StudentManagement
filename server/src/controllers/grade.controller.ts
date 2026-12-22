import { Request, Response, NextFunction } from "express";
import Grade, { IAssignment, IGrade } from "../models/grade.model";
import { Class, IClass } from "../models/class.model";
import mongoose, { Types } from "mongoose";

interface GradeStatistics {
  totalStudents: number;
  activeStudents: number;
  averageGrade: number;
  excellentCount: number;
  goodCount: number;
  aboveAverageCount: number;
  averageCount: number;
  belowAverageCount: number;
}

export const computeFinalGrade = (
  assignments: Pick<IAssignment, "score" | "maxScore" | "weight">[]
): number | undefined => {
  if (!assignments || assignments.length === 0) return undefined;

  const totalWeight = assignments.reduce((sum, a) => sum + a.weight, 0);
  if (totalWeight <= 0) return undefined;

  const weightedSum = assignments.reduce((sum, a) => {
    if (a.maxScore <= 0) return sum;
    return sum + (a.score / a.maxScore) * a.weight;
  }, 0);

  return Number(((weightedSum / totalWeight) * 10).toFixed(2));
};

export const createOrUpdateGrade = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { studentId, classId, assignments } = req.body;

    if (!Types.ObjectId.isValid(studentId) || !Types.ObjectId.isValid(classId)) {
      res.status(400).json({ message: "Invalid student or class ID" });
      return;
    }

    const classDoc = (await Class.findById(classId)) as IClass | null;
    if (!classDoc) {
      res.status(404).json({ message: "Class not found" });
      return;
    }
    if (!classDoc.students.some((id) => id.toString() === String(studentId))) {
      res.status(400).json({ message: "Student is not enrolled in this class" });
      return;
    }

    const finalGrade = computeFinalGrade(assignments);

    const grade = (await (Grade as any).findOneAndUpdate(
      { studentId, classId },
      { assignments, finalGrade },
      { new: true, upsert: true, runValidators: true }
    )) as IGrade & { _id: Types.ObjectId };

    if (!classDoc.grades.some((id) => id.toString() === grade._id.toString())) {
      classDoc.grades.push(grade._id);
      await classDoc.save();
    }

    res.status(200).json(grade);
  } catch (error) {
    next(error);
  }
};

export const getStudentGrade = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { studentId, classId } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(studentId) ||
      !mongoose.Types.ObjectId.isValid(classId)
    ) {
      res.status(400).json({ message: "Invalid student or class ID" });
      return;
    }

    const grade = await Grade.findOne({ studentId, classId });
    if (!grade) {
      res.status(404).json({ message: "Grade not found" });
      return;
    }

    res.status(200).json(grade);
  } catch (error) {
    next(error);
  }
};

export const getClassGrades = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { classId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(classId)) {
      res.status(400).json({ message: "Invalid class ID" });
      return;
    }

    const grades = await Grade.find({ classId }).populate(
      "studentId",
      "name email mssv"
    );

    grades.sort((a, b) => {
      const nameA = ((a.studentId as any)?.name || "") as string;
      const nameB = ((b.studentId as any)?.name || "") as string;
      return nameA.localeCompare(nameB);
    });

    res.status(200).json(grades);
  } catch (error) {
    next(error);
  }
};

export const getClassStatistics = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { classId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(classId)) {
      res.status(400).json({ message: "Invalid class ID" });
      return;
    }

    const classDoc = await Class.findById(classId);
    if (!classDoc) {
      res.status(404).json({ message: "Class not found" });
      return;
    }

    const grades = await Grade.find({ classId });

    const statistics: GradeStatistics = {
      totalStudents: classDoc.students.length,
      activeStudents: grades.length,
      averageGrade: 0,
      excellentCount: 0,
      goodCount: 0,
      aboveAverageCount: 0,
      averageCount: 0,
      belowAverageCount: 0,
    };

    if (grades.length > 0) {
      const totalGrade = grades.reduce(
        (sum, grade) => sum + (grade.finalGrade || 0),
        0
      );
      statistics.averageGrade = Number((totalGrade / grades.length).toFixed(2));

      grades.forEach((grade) => {
        const finalGrade = grade.finalGrade || 0;
        if (finalGrade >= 9.0) statistics.excellentCount++;
        else if (finalGrade >= 8.0) statistics.goodCount++;
        else if (finalGrade >= 7.0) statistics.aboveAverageCount++;
        else if (finalGrade >= 5.0) statistics.averageCount++;
        else statistics.belowAverageCount++;
      });
    }

    res.status(200).json(statistics);
  } catch (error) {
    next(error);
  }
};

export const deleteGrade = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { studentId, classId } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(studentId) ||
      !mongoose.Types.ObjectId.isValid(classId)
    ) {
      res.status(400).json({ message: "Invalid student or class ID" });
      return;
    }

    const grade = await Grade.findOneAndDelete({ studentId, classId });
    if (!grade) {
      res.status(404).json({ message: "Grade not found" });
      return;
    }

    await Class.findByIdAndUpdate(classId, {
      $pull: { grades: grade._id },
    });

    res.status(200).json({ message: "Grade deleted successfully" });
  } catch (error) {
    next(error);
  }
};
