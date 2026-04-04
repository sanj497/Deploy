import express from "express";
import { authMiddleware, adminMiddleware } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/multer.js"; // for evidence files
import Crime from "../Models/Crime.js";
import User from "../Models/usermodel.js";
import { sendCrimeAlertEmail } from "../utils/email.js";
const router = express.Router();

// // Haversine formula to calculate distance in km
// function getDistance(lat1, lon1, lat2, lon2) {
//   const R = 6371; // km
//   const dLat = (lat2 - lat1) * Math.PI / 180;
//   const dLon = (lon2 - lon1) * Math.PI / 180;
//   const a = Math.sin(dLat / 2) ** 2 +
//             Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
//             Math.sin(dLon / 2) ** 2;
//   const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
//   return R * c;
// }

// ------------------------
// Routes
// ------------------------

// 1️⃣ Report a new crime with file upload (authenticated users)
router.post("/report", authMiddleware, (req, res, next) => {
  const contentType = req.headers["content-type"] || "";

  // If JSON request (e.g. Postman testing), skip multer
  if (contentType.includes("application/json")) {
    return next();
  }

  // Otherwise handle multipart/form-data (real frontend with files)
  upload.array("evidence", 5)(req, res, (err) => {
    if (err) return res.status(400).json({ error: "Upload error", details: err.message });
    next();
  });
}, async (req, res) => {
  try {
    console.log("✅ BODY:", req.body);

    const { isAnonymous, title, description, crimeType, location } = req.body;

    // ✅ Support BOTH formats:
    // JSON:      { location: { address, lat, lng } }
    // FormData:  { address, lat, lng } (flat fields)
    const address = location?.address ?? req.body.address;
    const lat     = location?.lat     ?? req.body.lat;
    const lng     = location?.lng     ?? req.body.lng;

    // Validate
    if (!address || String(address).trim() === "") {
      return res.status(400).json({ error: "location.address is required" });
    }

    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);

    if (isNaN(parsedLat) || isNaN(parsedLng)) {
      return res.status(400).json({ error: "Valid lat and lng are required" });
    }

    const userId = req.user.id;

    const crime = new Crime({
      userId,
      isAnonymous: isAnonymous ?? false,
      title,
      description,
      crimeType,
      location: {
        address: String(address).trim(),
        lat: parsedLat,
        lng: parsedLng,
      },
    });

    // Only attach files if multipart upload happened
    if (req.files && req.files.length > 0) {
      crime.evidence = req.files.map(file => ({
        url: file.path,
        publicId: file.filename,
        resourceType: file.mimetype.startsWith("image") ? "image" : "raw",
      }));
    }

    await crime.save();

    const users = await User.find({});
    res.json({ success: true, crime, notifiedUsers: users.length });

    for (let user of users) {
      sendCrimeAlertEmail(user, crime).catch(err =>
        console.error(`Email failed for ${user.email}:`, err.message)
      );
    }

  } catch (err) {
    console.error("❌ Route error:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
});

// 2️⃣ Update crime status (admin only)
router.put("/:id/status", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const crime = await Crime.findByIdAndUpdate(req.params.id, { status }, { new: true });
    res.json({ success: true, crime });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// 3️⃣ Get all crimes (admin only)
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const crimes = await Crime.find({}).populate("userId", "email role");
    res.json({ success: true, crimes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;