// Level 3 support work: the photo feature is not assessed by any rubric row, and it was
// built with AI assistance. Declared in ai-disclosure/malachi-flynn.md.

// The image types we accept, and the file extension each one is saved with.
export const PHOTO_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const PHOTO_URL_PREFIX = "/uploads/";

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

// photo is multer's req.file ({ filename, mimetype, size }), or undefined when no photo was sent.
// Returns the photo fields to save on the item, or throws a 400.
// Both fields are always returned, so they overwrite any photoUrl or photoAlt sent in the form.
export function photoFields(photo, body = {}) {
  if (!photo) {
    return { photoUrl: null, photoAlt: null };
  }
  if (!PHOTO_TYPES[photo.mimetype]) {
    throw badRequest("Photo must be a JPG, PNG or WebP image.");
  }
  if (photo.size > MAX_PHOTO_BYTES) {
    throw badRequest("Photo must be 5 MB or smaller.");
  }
  const alt = typeof body.photoAlt === "string" ? body.photoAlt.trim() : "";
  if (!alt) {
    throw badRequest("Add a photo description so people who can't see the photo know what it shows.");
  }
  return { photoUrl: PHOTO_URL_PREFIX + photo.filename, photoAlt: alt };
}
