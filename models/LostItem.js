import mongoose from "mongoose";

const lostItemSchema = new mongoose.Schema(
  {
    title: String,
    description: String,
    category: String,
    location: String,
    date: Date,
    contactName: String,
    contactEmail: String,
    // Level 3 support work (photos): "/uploads/<file>" and its description, or null.
    photoUrl: String,
    photoAlt: String,
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default mongoose.model("LostItem", lostItemSchema);
