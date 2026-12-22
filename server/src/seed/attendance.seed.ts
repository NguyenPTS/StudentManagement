import mongoose, { Document } from "mongoose";
import Attendance, { AttendanceStatus } from "../models/attendance.model";
import { IClass } from "../models/class.model";

type ClassDocument = Document<unknown, {}, IClass> &
  IClass & { _id: mongoose.Types.ObjectId };

export const seedAttendance = async (classes: ClassDocument[]) => {
  const sampleDates = [
    "2026-11-17",
    "2026-11-24",
    "2026-12-01",
    "2026-12-08",
    "2026-12-15",
    "2026-12-22",
  ];

  let totalSessions = 0;

  for (let classIdx = 0; classIdx < classes.length; classIdx++) {
    const cls = classes[classIdx];

    for (let sessionIdx = 0; sessionIdx < sampleDates.length; sessionIdx++) {
      const records = cls.students.map((studentId, studentIdx) => {
        let status: AttendanceStatus = "present";
        let note: string | undefined;

        // Give student1 warning in MATH101 (2/6 absent = 33.3%), good attendance in other classes
        if (classIdx === 0 && studentIdx === 0 && (sessionIdx === 2 || sessionIdx === 4)) {
          status = "absent";
          note = "Vắng không phép";
        } else if ((studentIdx + classIdx) % 7 === 0 && sessionIdx >= 4) {
          status = "absent";
          note = "Vắng không phép";
        } else if ((studentIdx + sessionIdx) % 9 === 0) {
          status = "late";
          note = "Đến muộn 10 phút";
        } else if ((studentIdx + sessionIdx) % 13 === 0) {
          status = "excused";
          note = "Có đơn xin phép";
        }

        return { studentId, status, note };
      });

      if (records.length > 0) {
        await Attendance.create({
          classId: cls._id,
          date: sampleDates[sessionIdx],
          markedBy: cls.teacher,
          records,
        });
        totalSessions++;
      }
    }
  }

  console.log(`Seeded ${totalSessions} attendance sessions across ${classes.length} classes`);
};
