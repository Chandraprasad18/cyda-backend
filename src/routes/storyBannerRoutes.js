import express from "express";
import fs from "fs";
import path from "path";
import multer from "multer";
import {
    getStoryBanner,
    getStoryBannerById,
    createStoryBanner,
    updateStoryBanner,
    upsertStoryBanner,
    deleteStoryBanner,
    deleteStoryBannerCard
} from "../controllers/storyBannerController.js";

const router = express.Router();

const baseUploadsDir = path.resolve(
    process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads")
);
const bannerUploadDir = path.join(baseUploadsDir, "story-banners");
fs.mkdirSync(bannerUploadDir, { recursive: true });

const allowedBannerMimeTypes = new Set([
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp"
]);

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, bannerUploadDir);
    },
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
        const safeBase = path
            .basename(file.originalname || "story-banner", ext)
            .replace(/[^a-zA-Z0-9_-]/g, "-")
            .slice(0, 40);
        cb(null, `${Date.now()}-${safeBase}${ext}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        if (allowedBannerMimeTypes.has(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Only JPG, JPEG, PNG, and WEBP images are allowed"));
        }
    }
});

// Read
router.get("/", getStoryBanner);
router.get("/:id", getStoryBannerById);

// Create / Upsert
router.post("/", upload.any(), upsertStoryBanner);
router.post("/create", upload.any(), createStoryBanner);

// Edit / Update
router.put("/", upload.any(), updateStoryBanner);
router.patch("/", upload.any(), updateStoryBanner);
router.put("/:id", upload.any(), updateStoryBanner);
router.patch("/:id", upload.any(), updateStoryBanner);

// Delete banner or card
router.delete("/", deleteStoryBanner);
router.delete("/:id", deleteStoryBanner);
router.delete("/card/:cardIndex", deleteStoryBannerCard);
router.delete("/:id/card/:cardId", deleteStoryBannerCard);

export default router;