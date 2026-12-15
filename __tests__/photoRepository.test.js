// Level 3 support work: the photo feature is not assessed by any rubric row, and it was
// built with AI assistance. Declared in ai-disclosure/malachi-flynn.md.
import { test, expect, afterEach } from "@jest/globals";
import fs from "node:fs";
import path from "node:path";
import { remove, UPLOAD_DIR } from "../repositories/photoRepository.js";

const testName = "fedcba9876543210fedcba9876543210.png";
const testFile = path.join(UPLOAD_DIR, testName);

afterEach(() => {
  fs.rmSync(testFile, { force: true });
});

test("removes a photo by its URL", async () => {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.writeFileSync(testFile, "not really a png");

  await remove(`/uploads/${testName}`);

  expect(fs.existsSync(testFile)).toBe(false);
});

test("does nothing for a photo that is already gone", async () => {
  await expect(remove(`/uploads/${testName}`)).resolves.toBeUndefined();
});

test("never touches a file whose name we did not make", async () => {
  const packageJson = path.join(UPLOAD_DIR, "..", "package.json");

  await remove("../package.json");
  await remove("/uploads/../package.json");

  expect(fs.existsSync(packageJson)).toBe(true);
});
