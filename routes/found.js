import { Router } from "express";
import { getFoundItems, handlenewitem, deleteFoundItem } from "../controllers/foundController.js";
import requireLogin from "../middleware/requireLogin.js";
import uploadPhoto from "../middleware/photoUpload.js";


const fndrouter = Router();

fndrouter.get("/", getFoundItems);
// uploadPhoto (Level 3 support work) runs after requireLogin, so only logged-in users can upload
fndrouter.post("/", requireLogin, uploadPhoto, handlenewitem);
fndrouter.delete("/:id", requireLogin, deleteFoundItem);

export default fndrouter;