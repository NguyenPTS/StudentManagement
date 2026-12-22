import bcrypt from "bcryptjs";
import Student from "../models/student.model";
import User from "../models/user.model";

const STUDENT_NAMES = [
  "Nguyễn Văn An",
  "Trần Thị Bình",
  "Lê Hoàng Cường",
  "Phạm Minh Dung",
  "Hoàng Đức Em",
  "Vũ Ngọc Phương",
  "Đặng Quốc Gia",
  "Bùi Thu Hà",
  "Đỗ Thanh Hùng",
  "Ngô Lan Hương",
  "Dương Minh Khang",
  "Lý Bảo Linh",
  "Trương Quang Minh",
  "Phan Thảo Ngân",
  "Võ Tấn Phát",
  "Huỳnh Nhật Quang",
  "Nguyễn Hải Sơn",
  "Trần Mỹ Tâm",
  "Lê Anh Tuấn",
  "Phạm Khánh Uyên",
  "Hoàng Gia Vinh",
  "Vũ Kiều Xuân",
  "Đặng Hải Yến",
  "Bùi Đức Trung",
];

const ADMIN_CLASSES = ["K66-CNTT1", "K66-CNTT2", "K66-KTPM1", "K66-KHMT1"];
const CITIES = [
  "Hà Nội",
  "TP. Hồ Chí Minh",
  "Đà Nẵng",
  "Hải Phòng",
  "Cần Thơ",
  "Huế",
];

export const seedStudents = async () => {
  const defaultPasswordHash = await bcrypt.hash("student123", 10);
  const docs = [];

  for (let i = 0; i < STUDENT_NAMES.length; i++) {
    const num = i + 1;
    const email = `student${num}@example.com`;
    const name = STUDENT_NAMES[i];
    const mssv = `2024${String(num).padStart(4, "0")}`;
    const status =
      i === 21 || i === 22
        ? "inactive"
        : i === 23
        ? "graduated"
        : "active";

    // Provision Student Portal accounts for the first 10 students
    let userId = undefined;
    if (i < 10) {
      const studentUser = await User.create({
        name,
        email,
        password: defaultPasswordHash,
        role: "student",
        status: "active",
      });
      userId = studentUser._id;
    }

    const created = await Student.create({
      mssv,
      name,
      dob: new Date(2004, i % 12, (i % 25) + 1),
      email,
      class: ADMIN_CLASSES[i % ADMIN_CLASSES.length],
      phone: `098765${String(1000 + num)}`,
      address: `${CITIES[i % CITIES.length]}, Việt Nam`,
      status,
      ...(userId ? { user: userId } : {}),
    });
    docs.push(created);
  }

  console.log(`Seeded ${docs.length} students (10 with Student Portal accounts)`);
  return docs;
};
