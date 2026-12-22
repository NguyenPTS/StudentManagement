import mongoose, { Document, Schema } from "mongoose";

export type AttendanceStatus = "present" | "late" | "absent" | "excused";

export interface IAttendanceRecord {
  studentId: mongoose.Types.ObjectId;
  status: AttendanceStatus;
  note?: string;
}

export interface IAttendance extends Document {
  classId: mongoose.Types.ObjectId;
  date: string; // YYYY-MM-DD
  markedBy: mongoose.Types.ObjectId;
  records: IAttendanceRecord[];
  createdAt: Date;
  updatedAt: Date;
}

const attendanceRecordSchema = new Schema<IAttendanceRecord>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    status: {
      type: String,
      enum: ["present", "late", "absent", "excused"],
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 200,
    },
  },
  { _id: false }
);

const attendanceSchema = new Schema<IAttendance>(
  {
    classId: {
      type: Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    date: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "Ngày điểm danh phải có định dạng YYYY-MM-DD"],
    },
    markedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    records: {
      type: [attendanceRecordSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

attendanceSchema.index({ classId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ "records.studentId": 1 });

const Attendance = mongoose.model<IAttendance>("Attendance", attendanceSchema);

export default Attendance;
