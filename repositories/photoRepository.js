// Level 3 support work: the photo feature is not assessed by any rubric row, and it was
// built with AI assistance. Declared in ai-disclosure/malachi-flynn.md.

// The only layer that touches photo files on disk, the same way the other
// repositories are the only layer that touches MongoDB.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const UPLOAD_DIR = fileURLToPath(new URL("../uploads/", import.meta.url));

// Photos are saved under names we make ourselves (32 hex characters and an image extension).
// Anything else is ignored, so a stored value can never point at another file on the server.
const SAFE_NAME = /^[a-f0-9]{32}\.(jpg|png|webp)$/;

// Takes a file name ("abc.jpg") or a photo URL ("/uploads/abc.jpg").
export async function remove(nameOrUrl) {
  if (!nameOrUrl) {
    return;
  }
  const name = path.basename(String(nameOrUrl));
  if (!SAFE_NAME.test(name)) {
    return;
  }
  try {
    await fs.unlink(path.join(UPLOAD_DIR, name));
  } catch (err) {
    // Already gone is fine. Anything else is logged instead of failing the request,
    // because the item itself has already been saved or deleted by then.
    if (err.code !== "ENOENT") {
      console.error("Could not remove photo", name, err);
    }
  }
}
