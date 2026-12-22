import mongoose from "mongoose";
import User from "../models/user.model";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

dotenv.config();

const MONGO_URI = process.env.MONGODB_URI || "";
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || "admin@studentmanagement.com";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || "Admin@123";

const seedAdmin = async () => {
  try {
    if (!MONGO_URI) {
      throw new Error("MONGODB_URI is required");
    }

    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB");

    const existingAdmin = await User.findOne({ email: ADMIN_EMAIL });
    if (existingAdmin) {
      console.log("Admin account already exists");
      process.exit(0);
    }

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);
    const admin = new User({
      name: "Administrator",
      email: ADMIN_EMAIL,
      password: hashedPassword,
      role: "admin",
      status: "active",
    });

    await admin.save();
    console.log(`Admin account created successfully (${ADMIN_EMAIL})`);
    process.exit(0);
  } catch (error) {
    console.error("Error seeding admin:", error);
    process.exit(1);
  }
};

seedAdmin();
