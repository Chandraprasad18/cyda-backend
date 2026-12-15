import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";

import {
    getTenderHero,
    updateTenderHero
} from "../controllers/trendersHeroController.js";

const router = express.Router();

const uploadDir = path.resolve(
    process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads")
);

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const allowedMimeTypes = new Set([
    "image/jpeg",
    "image/png",
    "image/webp"
]);

const allowedExtensions = new Set([
    ".jpg",
    ".jpeg",
    ".png",
    ".webp"
]);

const allowedFieldNames = new Set([
    "banner",
    "image",
    "file"
]);

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const safeExt = allowedExtensions.has(ext) ? ext : ".jpg";
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
        cb(null, `tender-banner-${uniqueSuffix}${safeExt}`);
    }
});

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();

    if (allowedMimeTypes.has(file.mimetype) && allowedExtensions.has(ext)) {
        cb(null, true);
    } else {
        cb(new Error("Only JPG, PNG and WEBP images are allowed."));
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

const handleBannerUpload = (req, res, next) => {
    upload.any()(req, res, (err) => {
        if (!err) {
            if (!req.file && Array.isArray(req.files) && req.files.length > 0) {
                const matchedFile =
                    req.files.find((f) => allowedFieldNames.has(f.fieldname)) ||
                    req.files[0];
                req.file = matchedFile;
            }
            return next();
        }

        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                success: false,
                message: "Image size must be below 5 MB."
            });
        }

        return res.status(400).json({
            success: false,
            message: err.message || "File upload failed."
        });
    });
};

// Test route (/api/tenders/hero/test)
router.get("/test", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Tender Hero Routes Working Successfully"
    });
});

// GET current banner (/api/tenders/hero)
router.get("/", getTenderHero);

// POST upload / change banner image only (/api/tenders/hero)
router.post("/", handleBannerUpload, updateTenderHero);

export default router;