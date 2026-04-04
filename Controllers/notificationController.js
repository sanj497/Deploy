import Notification from "../Models/Notification.js";
import Crime from "../Models/Crime.js";
import User from "../Models/usermodel.js";



//  CREATE NOTIFICATION

export const notifyUserCrimeStatus = async (crimeId) => {

  try {

    const crime = await Crime.findById(crimeId);

    if (!crime) return;

    const user = await User.findById(crime.userId);

    if (!user) return;

    await Notification.create({

      userId: user._id,

      crimeId: crime._id,   // ✅ VERY IMPORTANT

      message:
        `The status of your reported crime "${crime.title}" has been updated to "${crime.status}".`

    });

  } catch (error) {

    console.error("notifyUserCrimeStatus error:", error);

  }

};



//  GET USER NOTIFICATIONS 

export const getUserNotifications = async (req, res) => {

  try {

    // ✅ From authMiddleware token
    const userId = req.user._id;

    const notifications = await Notification
      .find({ userId })
      .populate("crimeId","title status location")
      .sort({ createdAt: -1 });

    res.json(notifications);

  } catch (error) {

    console.error("getUserNotifications error:", error);

    res.status(500).json({ msg: "Server error" });

  }

};