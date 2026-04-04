import mongoose from "mongoose";

const crimeSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    isAnonymous: { type: Boolean, default: false },
    title: { type: String, required: true },
    description: { type: String, required: true },
    crimeType: { type: String, required: true },
    location: {
      address: { type: String, required: true },
      lat: { type: Number },
      lng: { type: Number },
    },
    evidence: [
      {
        url: String,
        publicId: String,
        resourceType: String, // image/raw
      },
    ],
    status: {
      type: String,
            enum: ["Pending", "Accepted", "Rejected"],

      default: "Pending",
    },
    
  },
  { timestamps: true }
);

export default mongoose.model("Crime", crimeSchema);
