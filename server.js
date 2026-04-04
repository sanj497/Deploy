import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/mongodb.js";

import userroute from "./Route/userroute.js";
import reportroute from "./Route/crimeRoutes.js";
import notificationroute from "./Route/notificationRoutes.js";
import feedbackroute from "./Route/FeedbackRoutes.js";
import Crimereportroutes from "./Route/Crimereportroutes.js";
import complaintRoutes from "./Route/Complaintroutes.js";

dotenv.config();

const app = express();

// 🔥 Prevent multiple DB connections (IMPORTANT for serverless)
let isConnected = false;

async function connectServer() {
  if (!isConnected) {
    try {
      await connectDB();
      isConnected = true;
      console.log("✅ MongoDB Connected");
    } catch (error) {
      console.error("❌ DB Connection Error:", error);
    }
  }
}

// ✅ Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

// 🔥 Ensure DB connection before handling requests
app.use(async (req, res, next) => {
  await connectServer();
  next();
});

// ✅ Routes
app.use("/api/auth", userroute);
app.use("/api/report", reportroute);
app.use("/api/notifications", notificationroute);
app.use("/api/feedback", feedbackroute);
app.use("/api/map", Crimereportroutes);
app.use("/api/complaints", complaintRoutes);

// ✅ Default Route
app.get("/", (req, res) => {
  res.send("🚀 API is running...");
});

// ❌ DO NOT use app.listen()
// ✅ Export app for Vercel
export default app;