import Crime from "../Models/Crime.js";
import path from "path";
import fs from "fs";
import { notifyUserCrimeStatus } from "../Controllers/notificationController.js"; // ✅ named import

// Create a new crime report
export const createCrimeReport = async (req, res) => {
  try {
    const {
      title,
      description,
      crimeType,
      address,
      lat,
      lng,
      isAnonymous,
    } = req.body || {};

    const { userId } = req.params;

    if (!title || !description || !crimeType || !address) {
      return res.status(400).json({ msg: "All fields are required" });
    }

    const evidenceFiles =
      req.files?.map((file) => ({
        url: file.path,
        publicId: file.filename,
        resourceType: file.resource_type || undefined,
      })) || [];

    const newCrime = await Crime.create({
      userId: userId || req.user?._id || null,
      isAnonymous: String(isAnonymous).toLowerCase() === "true",
      title,
      description,
      crimeType,
      location: {
        address,
        lat: lat !== undefined ? Number(lat) : null,
        lng: lng !== undefined ? Number(lng) : null,
      },
      evidence: evidenceFiles,
    });

    // 🔥 FIND NEARBY USERS (5km radius)
    if (lat && lng) {
      const nearbyUsers = await User.find({
        location: {
          $near: {
            $geometry: {
              type: "Point",
              coordinates: [Number(lng), Number(lat)],
            },
            $maxDistance: 5000, // 5 km
          },
        },
      });

      // 🔔 Send alert to each nearby user
      for (let user of nearbyUsers) {
        if (user.fcmToken) {
          await admin.messaging().send({
            token: user.fcmToken,
            notification: {
              title: "🚨 Crime Alert Near You!",
              body: title,
            },
          });
        }
      }
    }

    res.status(201).json({
      msg: "Crime reported successfully",
      crime: newCrime,
    });

  } catch (error) {
    console.error("createCrimeReport error:", error);
    res.status(500).json({
      msg: "Server error",
      error: error.message,
    });
  }
};



// Update crime status (for police/admin)
export const updateCrimeStatus = async (req, res) => {
  try {
    const { status } = req.body || {};// Pending | Accepted | Rejected

    // Allow only valid statuses
    if (!["Pending", "Accepted", "Rejected"].includes(status)) {
      return res.status(400).json({ msg: "Invalid status" });
    }

    // Update crime status
    const crime = await Crime.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!crime) {
      return res.status(404).json({ msg: "Crime not found" });
    }

    // Notify the user separately
    await notifyUserCrimeStatus(crime._id);

    res.json({ msg: "Status updated and user notified", crime });
  } catch (error) {
    console.error("updateCrimeStatus error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};


//get all for admin
// GET all crimes (admin only)
export const getAllCrimes = async (req, res) => {
  try {
    const crimes = await Crime.find()
      .populate("userId", "email role")
      .sort({ createdAt: -1 });

    res.json({ crimes });
  } catch (error) {
    console.error("getAllCrimes error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};
