
import foundRepository from "../repositories/foundRepository.js";
import * as photoRepository from "../repositories/photoRepository.js";
import { isOwnerOrAdmin } from "./ownership.js";
import { photoFields } from "./photoRules.js";

class FoundItmService {
  async getFoundItems() {
    return foundRepository.findAll();
  }

  // photo is the uploaded file from middleware/photoUpload.js, or undefined.
  async addFoundItem(body = {}, user, photo) {
    try {
      return await this.saveFoundItem(body, user, photo);
    } catch (err) {
      // Level 3 support work (photos), see ai-disclosure/malachi-flynn.md:
      // a rejected post should not leave its uploaded photo behind on disk.
      await photoRepository.remove(photo?.filename);
      throw err;
    }
  }

  async saveFoundItem(body, user, photo) {
    const checkFields = [
      "title",
      "category",
      "location",
      "contactName",
      "contactEmail",
    ];

    const emptyFields = [];

    for (const field of checkFields) {
      if (typeof body[field] !== "string" || !body[field].trim()) {
        emptyFields.push(field);
      }
    }

    if (emptyFields.length > 0) {
      const valderror = new Error(
        `Empty required fields: ${emptyFields.join(", ")}`
      );
      valderror.status = 400;
      throw valderror;
    }

    // owner comes last so an owner field in the form can't override the logged-in user.
    // The photo fields also come after ...body, so a photoUrl typed into the form is ignored.
    const data = {
      ...body,
      date: body.date || new Date(),
      ...photoFields(photo, body),
      owner: user.id,
    };

    return foundRepository.create(data);
  }

  async removeFoundItem(id, user) {
    const item = await foundRepository.findById(id);
    if (item == null) {
      const err = new Error("Found item not found");
      err.status = 404;
      throw err;
    }

    if (!isOwnerOrAdmin(user, item)) {
      const err = new Error("You can only delete found items you posted");
      err.status = 403;
      throw err;
    }

    const deleted = await foundRepository.removeById(id);
    // Level 3 support work (photos): the photo goes once the item itself is deleted.
    await photoRepository.remove(item.photoUrl);
    return deleted;
  }
}

export default new FoundItmService();
