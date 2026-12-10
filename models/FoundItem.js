import mongoose from "mongoose";

const foundItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: String,
    category: { type: String, required: true },
    location: { type: String, required: true },
    date: Date,
    contactName: { type: String, required: true },
    contactEmail: { type: String, required: true },
    // Level 3 support work (photos): "/uploads/<file>" and its description, or null.
    photoUrl: String,
    photoAlt: String,
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);
export default mongoose.model("FoundItem", foundItemSchema);
