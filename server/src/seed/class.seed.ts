import mongoose from "mongoose";
import { Class, IClass } from "../models/class.model";
import { ITeacher } from "../models/teacher.model";
import { IStudent } from "../models/student.model";

export async function seedClasses(
  teachers: (ITeacher & { _id: mongoose.Types.ObjectId })[],
  students: (IStudent & { _id: mongoose.Types.ObjectId })[]
) {
  try {
    console.log("Creating classes...");
    await Class.deleteMany({});

    const activeStudents = students.filter((s) => s.status === "active");

    const classTemplates = [
      {
        name: "Giải tích & Đại số tuyến tính",
        code: "MATH101",
        description: "Nền tảng toán cao cấp cho kỹ thuật và khoa học máy tính",
        teacherIndex: 0,
        subject: "Toán học",
        maxStudents: 20,
        studentSlice: activeStudents.slice(0, 16),
        schedule: [
          { dayOfWeek: 1, startTime: "07:30", endTime: "09:30" },
          { dayOfWeek: 3, startTime: "07:30", endTime: "09:30" },
        ],
      },
      {
        name: "Vật lý đại cương",
        code: "PHYS101",
        description: "Cơ học, nhiệt học và điện từ học cơ bản",
        teacherIndex: 1,
        subject: "Vật lý",
        maxStudents: 15, // 14/15 = 93% => demonstrates capacity alert
        studentSlice: activeStudents.slice(0, 14),
        schedule: [
          { dayOfWeek: 2, startTime: "08:00", endTime: "10:00" },
          { dayOfWeek: 4, startTime: "08:00", endTime: "10:00" },
        ],
      },
      {
        name: "Lập trình cơ sở",
        code: "CS101",
        description: "Tư duy thuật toán và lập trình TypeScript / JavaScript",
        teacherIndex: 2,
        subject: "Khoa học máy tính",
        maxStudents: 25,
        studentSlice: activeStudents.slice(0, 18),
        schedule: [
          { dayOfWeek: 1, startTime: "13:30", endTime: "15:30" },
          { dayOfWeek: 5, startTime: "09:00", endTime: "11:00" },
        ],
      },
      {
        name: "Cấu trúc dữ liệu & Giải thuật",
        code: "CS201",
        description: "Cây, đồ thị, quy hoạch động và phân tích độ phức tạp",
        teacherIndex: 2,
        subject: "Khoa học máy tính",
        maxStudents: 20,
        studentSlice: activeStudents.slice(0, 15),
        schedule: [
          { dayOfWeek: 3, startTime: "13:30", endTime: "15:30" },
          { dayOfWeek: 6, startTime: "08:30", endTime: "10:30" },
        ],
      },
      {
        name: "Xác suất & Thống kê ứng dụng",
        code: "STAT202",
        description: "Phân phối xác suất, kiểm định giả thuyết và hồi quy",
        teacherIndex: 0,
        subject: "Thống kê",
        maxStudents: 20,
        studentSlice: activeStudents.slice(4, 20),
        schedule: [
          { dayOfWeek: 2, startTime: "14:00", endTime: "16:00" },
          { dayOfWeek: 4, startTime: "14:00", endTime: "16:00" },
        ],
      },
    ];

    const classes = classTemplates.map((template) => ({
      name: template.name,
      code: template.code,
      description: template.description,
      subject: template.subject,
      academicYear: "2025-2026",
      semester: 1,
      teacher: teachers[template.teacherIndex].user,
      students: template.studentSlice.map((student) => student._id),
      schedule: template.schedule,
      maxStudents: template.maxStudents,
      status: "active" as const,
    }));

    const createdClasses = await Class.create(classes);

    console.log("Classes seeded successfully:");
    createdClasses.forEach((cls: IClass) => {
      console.log(`  - ${cls.code}: ${cls.name} (${cls.students.length}/${cls.maxStudents})`);
    });

    return createdClasses;
  } catch (error) {
    console.error("Error seeding classes:", error);
    throw error;
  }
}
