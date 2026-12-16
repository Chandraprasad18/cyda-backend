import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";

import {
    getTenderDocuments,
    downloadTenderDocument,
    createTenderDocument,
    updateTenderDocument,
    deleteTenderDocument
} from "../controllers/tenderDocumentController.js";

const router = express.Router();

// ========================================
// STORAGE DIRECTORY
// ========================================

const UPLOADS_ROOT = path.resolve(
    process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads")
);

const uploadDir = UPLOADS_ROOT;

fs.mkdirSync(uploadDir, { recursive: true });

console.log("Tender document storage:", uploadDir);

// ========================================
// ALLOWED FILE TYPES
// ========================================

const allowedFieldNames = new Set([
    "pdf",
    "word",
    "doc",
    "docx",
    "image",
    "img",
    "file",
    "document",
    "report"
]);

const ALLOWED_EXTENSIONS = new Set([
    ".pdf",
    ".doc",
    ".docx",
    ".png",
    ".jpg",
    ".jpeg",
    ".webp"
]);

const ALLOWED_MIME_TYPES = new Set([
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/png",
    "image/jpeg",
    "image/webp",
    "application/octet-stream"
]);

// ========================================
// MULTER STORAGE
// ========================================

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },

    filename: (req, file, cb) => {
        const rawExt = path.extname(file.originalname || "").toLowerCase();
        const ext = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : ".pdf";

        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;

        cb(null, `tender-doc-${uniqueSuffix}${ext}`);
    }
});

// ========================================
// FILE FILTER
// ========================================

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const isAllowedExt = ALLOWED_EXTENSIONS.has(ext);
    const isAllowedMime = ALLOWED_MIME_TYPES.has(file.mimetype);

    if (isAllowedExt && isAllowedMime) {
        return cb(null, true);
    }

    return cb(
        new Error("Only PDF, Word (.doc, .docx), and Image (.png, .jpg, .jpeg, .webp) files are allowed.")
    );
};

// ========================================
// MULTER CONFIG
// ========================================

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 15 * 1024 * 1024
    }
});

// ========================================
// UPLOAD MIDDLEWARE
// ========================================

const handleDocumentUpload = (req, res, next) => {
    upload.any()(req, res, (err) => {
        if (err) {
            if (err.code === "LIMIT_FILE_SIZE") {
                return res.status(400).json({
                    success: false,
                    message: "File size must be below 15 MB."
                });
            }

            return res.status(400).json({
                success: false,
                message: err.message || "Document upload failed."
            });
        }

        if (!req.file && Array.isArray(req.files) && req.files.length > 0) {
            const matchedFile =
                req.files.find((file) => allowedFieldNames.has(file.fieldname)) ||
                req.files[0];

            req.file = matchedFile;
        }

        next();
    });
};

// ========================================
// ROUTES
// ========================================

// GET all documents
router.get("/", getTenderDocuments);

// DOWNLOAD document
router.get("/download/:id", downloadTenderDocument);

// CREATE document
router.post("/", handleDocumentUpload, createTenderDocument);

// UPDATE document
router.put("/:id", handleDocumentUpload, updateTenderDocument);

// DELETE document
router.delete("/:id", deleteTenderDocument);

export default router;