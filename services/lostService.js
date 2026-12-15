import * as lostRepository from "../repositories/lostRepository.js";
import * as photoRepository from "../repositories/photoRepository.js";
import { isOwnerOrAdmin } from "./ownership.js";
import { photoFields } from "./photoRules.js";

const REQUIRED_FIELDS = ["title", "category", "location", "contactName", "contactEmail"];

export async function listLostItems() {
  return lostRepository.findAll();
}

// photo is the uploaded file from middleware/photoUpload.js, or undefined.
export async function reportLostItem(body = {}, user, photo) {
  try {
    return await saveLostItem(body, user, photo);
  } catch (err) {
    // Level 3 support work (photos), see ai-disclosure/malachi-flynn.md:
    // a rejected post should not leave its uploaded photo behind on disk.
    await photoRepository.remove(photo?.filename);
    throw err;
  }
}

async function saveLostItem(body, user, photo) {
  const missing = REQUIRED_FIELDS.filter((field) => !body[field]);
  if (missing.length > 0) {
    const err = new Error(`Missing required field(s): ${missing.join(", ")}`);
    err.status = 400;
    throw err;
  }

  const { title, description, category, location, date, contactName, contactEmail } = body;
  return lostRepository.create({
    title,
    description,
    category,
    location,
    contactName,
    contactEmail,
    date: date || new Date(),
    ...photoFields(photo, body),
    owner: user.id,
  });
}

export async function removeLostItem(id, user) {
  const item = await lostRepository.findById(id);
  if (item == null) {
    const err = new Error(`Lost item not found`);
    err.status = 404;
    throw err;
  }

  if (!isOwnerOrAdmin(user, item)) {
    const err = new Error("You can only delete lost items you posted");
    err.status = 403;
    throw err;
  }

  const deleted = await lostRepository.removeById(id);
  // Level 3 support work (photos): the photo goes once the item itself is deleted.
  await photoRepository.remove(item.photoUrl);
  return deleted;
}
