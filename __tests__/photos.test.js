// Level 3 support work: the photo feature is not assessed by any rubric row, and it was
// built with AI assistance. Declared in ai-disclosure/malachi-flynn.md.
import { jest, describe, test, expect, beforeEach } from "@jest/globals";

const lostRepo = {
  findAll: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  removeById: jest.fn(),
};
const foundRepo = {
  findAll: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  removeById: jest.fn(),
};
const removePhoto = jest.fn();

jest.unstable_mockModule("../repositories/lostRepository.js", () => lostRepo);
jest.unstable_mockModule("../repositories/foundRepository.js", () => ({ default: foundRepo }));
jest.unstable_mockModule("../repositories/photoRepository.js", () => ({
  remove: removePhoto,
  UPLOAD_DIR: "/tmp/not-used",
}));

const { reportLostItem, removeLostItem } = await import("../services/lostService.js");
const { default: foundService } = await import("../services/foundService.js");

const owner = { id: "user-a", username: "alice", role: "member" };
const otherMember = { id: "user-b", username: "bob", role: "member" };

const validBody = () => ({
  title: "Blue backpack",
  category: "Bags",
  location: "Du Bois Library",
  contactName: "Sam Minuteman",
  contactEmail: "sam@umass.edu",
  photoAlt: "  Blue backpack with a UMass patch  ",
});

// What multer hands the controller as req.file
const photo = (overrides = {}) => ({
  filename: "0123456789abcdef0123456789abcdef.jpg",
  mimetype: "image/jpeg",
  size: 200_000,
  ...overrides,
});

const itemWithPhoto = (userId) => ({
  _id: "item-1",
  title: "Blue backpack",
  owner: { toString: () => userId },
  photoUrl: "/uploads/0123456789abcdef0123456789abcdef.jpg",
});

beforeEach(() => {
  jest.resetAllMocks();
  lostRepo.create.mockImplementation(async (data) => data);
  foundRepo.create.mockImplementation(async (data) => data);
});

describe("posting a lost item with a photo", () => {
  test("saves the photo URL and the trimmed description", async () => {
    const saved = await reportLostItem(validBody(), owner, photo());

    expect(saved.photoUrl).toBe("/uploads/0123456789abcdef0123456789abcdef.jpg");
    expect(saved.photoAlt).toBe("Blue backpack with a UMass patch");
    expect(removePhoto).not.toHaveBeenCalled();
  });

  test("saves no photo fields when no photo is sent", async () => {
    const saved = await reportLostItem(validBody(), owner, undefined);

    expect(saved.photoUrl).toBeNull();
    expect(saved.photoAlt).toBeNull();
  });

  test("ignores a photoUrl typed into the form", async () => {
    const body = { ...validBody(), photoUrl: "https://example.com/not-ours.jpg" };

    const saved = await reportLostItem(body, owner, undefined);

    expect(saved.photoUrl).toBeNull();
  });

  test.each([
    ["a GIF", photo({ mimetype: "image/gif", filename: "0123456789abcdef0123456789abcdef.gif" }), "JPG, PNG or WebP"],
    ["a file over 5 MB", photo({ size: 5 * 1024 * 1024 + 1 }), "5 MB"],
  ])("rejects %s with a 400 and removes the upload", async (_, badPhoto, text) => {
    await expect(reportLostItem(validBody(), owner, badPhoto)).rejects.toMatchObject({
      status: 400,
      message: expect.stringContaining(text),
    });
    expect(lostRepo.create).not.toHaveBeenCalled();
    expect(removePhoto).toHaveBeenCalledWith(badPhoto.filename);
  });

  test("requires a photo description when a photo is attached", async () => {
    const body = { ...validBody(), photoAlt: "   " };

    await expect(reportLostItem(body, owner, photo())).rejects.toMatchObject({ status: 400 });
    expect(lostRepo.create).not.toHaveBeenCalled();
    expect(removePhoto).toHaveBeenCalledWith(photo().filename);
  });

  test("removes the upload when another field is missing", async () => {
    const body = validBody();
    delete body.title;

    await expect(reportLostItem(body, owner, photo())).rejects.toMatchObject({ status: 400 });
    expect(removePhoto).toHaveBeenCalledWith(photo().filename);
  });

  test("removes the upload when saving to the database fails", async () => {
    lostRepo.create.mockRejectedValue(new Error("database down"));

    await expect(reportLostItem(validBody(), owner, photo())).rejects.toThrow("database down");
    expect(removePhoto).toHaveBeenCalledWith(photo().filename);
  });
});

describe("deleting a lost item with a photo", () => {
  test("the owner's delete also removes the photo file", async () => {
    const item = itemWithPhoto(owner.id);
    lostRepo.findById.mockResolvedValue(item);
    lostRepo.removeById.mockResolvedValue(item);

    await removeLostItem("item-1", owner);

    expect(lostRepo.removeById).toHaveBeenCalledWith("item-1");
    expect(removePhoto).toHaveBeenCalledWith(item.photoUrl);
  });

  test("a non-owner gets a 403 and the photo stays", async () => {
    lostRepo.findById.mockResolvedValue(itemWithPhoto(owner.id));

    await expect(removeLostItem("item-1", otherMember)).rejects.toMatchObject({ status: 403 });
    expect(lostRepo.removeById).not.toHaveBeenCalled();
    expect(removePhoto).not.toHaveBeenCalled();
  });
});

describe("found items with a photo", () => {
  test("saves the photo and overrides a photoUrl typed into the form", async () => {
    const body = { ...validBody(), photoUrl: "https://example.com/not-ours.jpg" };

    const saved = await foundService.addFoundItem(body, owner, photo());

    expect(saved.photoUrl).toBe("/uploads/0123456789abcdef0123456789abcdef.jpg");
    expect(saved.photoAlt).toBe("Blue backpack with a UMass patch");
    expect(saved.owner).toBe(owner.id);
  });

  test("rejects a wrong file type with a 400 and removes the upload", async () => {
    const badPhoto = photo({ mimetype: "text/html", filename: "page.html" });

    await expect(foundService.addFoundItem(validBody(), owner, badPhoto)).rejects.toMatchObject({
      status: 400,
    });
    expect(foundRepo.create).not.toHaveBeenCalled();
    expect(removePhoto).toHaveBeenCalledWith("page.html");
  });

  test("the owner's delete also removes the photo file", async () => {
    const item = itemWithPhoto(owner.id);
    foundRepo.findById.mockResolvedValue(item);
    foundRepo.removeById.mockResolvedValue(item);

    await foundService.removeFoundItem("item-1", owner);

    expect(removePhoto).toHaveBeenCalledWith(item.photoUrl);
  });

  test("a non-owner gets a 403 and the photo stays", async () => {
    foundRepo.findById.mockResolvedValue(itemWithPhoto(owner.id));

    await expect(foundService.removeFoundItem("item-1", otherMember)).rejects.toMatchObject({
      status: 403,
    });
    expect(removePhoto).not.toHaveBeenCalled();
  });
});
