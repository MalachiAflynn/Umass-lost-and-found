// Level 3 support work: the photo feature is not assessed by any rubric row, and it was
// built with AI assistance. Declared in ai-disclosure/malachi-flynn.md.

// Reads one optional "photo" file from a multipart form and saves it to uploads/.
// Runs after requireLogin, so logged-out requests never get to upload anything.
import fs from "node:fs";
import crypto from "node:crypto";
import multer from "multer";
import { UPLOAD_DIR } from "../repositories/photoRepository.js";
import { PHOTO_TYPES, MAX_PHOTO_BYTES } from "../services/photoRules.js";

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    // A random name, never the uploader's file name, with the extension taken from the type we checked.
    filename: (req, file, cb) => {
      cb(null, `${crypto.randomBytes(16).toString("hex")}.${PHOTO_TYPES[file.mimetype]}`);
    },
  }),
  limits: { fileSize: MAX_PHOTO_BYTES, files: 1 },
  // Wrong types are turned away before anything is written to disk.
  fileFilter: (req, file, cb) => {
    if (PHOTO_TYPES[file.mimetype]) {
      return cb(null, true);
    }
    const err = new Error("Photo must be a JPG, PNG or WebP image.");
    err.status = 400;
    cb(err);
  },
}).single("photo");

export default function uploadPhoto(req, res, next) {
  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      err.status = 400;
      err.message =
        err.code === "LIMIT_FILE_SIZE"
          ? "Photo must be 5 MB or smaller."
          : "Only one photo can be attached to an item.";
    }
    next(err);
  });
}
