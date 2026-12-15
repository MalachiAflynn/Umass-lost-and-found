import { Router } from "express";
import { showLostPage, createLostItem, deleteLostItem } from "../controllers/lostController.js";
import requireLogin from "../middleware/requireLogin.js";
import uploadPhoto from "../middleware/photoUpload.js";

const router = Router();

router.get("/", showLostPage);
// uploadPhoto (Level 3 support work) runs after requireLogin, so only logged-in users can upload
router.post("/", requireLogin, uploadPhoto, createLostItem);
router.delete("/:id", requireLogin, deleteLostItem);

export default router;