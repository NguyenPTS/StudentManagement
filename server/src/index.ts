import mongoose from "mongoose";
import app from "./app";
import { env, getJwtSecret } from "./config/env";

// Fail fast if required secrets are missing
getJwtSecret();

if (!env.mongoUri) {
  throw new Error("MONGODB_URI environment variable is required");
}

mongoose
  .connect(env.mongoUri)
  .then(() => {
    console.log("MongoDB connected successfully");
    app.listen(env.port, () => {
      console.log(`Server running on http://localhost:${env.port}`);
      console.log(`Swagger docs available at http://localhost:${env.port}/api-docs`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });
