import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";

import {
    getTenderDocuments,
<<<<<<< HEAD
    downloadTenderDocument,
=======
>>>>>>> dae363b1b7ae9935b3dd913c8248a293f54633e2
    createTenderDocument,
    updateTenderDocument,
    deleteTenderDocument
} from "../controllers/tenderDocumentController.js";

const router = express.Router();

const uploadDir = path.join(process.cwd(), "uploads", "tenders", "docs");

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const allowedFieldNames = new Set([
    "pdf",
    "word",
    "doc",
    "docx",
    "file",
    "document",
    "report"
]);

const ALLOWED_EXTENSIONS = new Set([".pdf", ".doc", ".docx"]);

const ALLOWED_MIME_TYPES = new Set([
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/octet-stream"
]);

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : ".pdf";
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
        cb(null, `tender-doc-${uniqueSuffix}${safeExt}`);
    }
});

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const isAllowedExt = ALLOWED_EXTENSIONS.has(ext);
    const isAllowedMime =
        ALLOWED_MIME_TYPES.has(file.mimetype) ||
        file.mimetype.startsWith("application/");

    if (isAllowedExt && isAllowedMime) {
        cb(null, true);
    } else {
        cb(new Error("Only PDF and Word (.doc, .docx) files are allowed."));
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 15 * 1024 * 1024 // 15 MB
    }
});

const handleDocumentUpload = (req, res, next) => {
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
                message: "File size must be below 15 MB."
            });
        }

        return res.status(400).json({
            success: false,
            message: err.message || "Document upload failed."
        });
    });
};

<<<<<<< HEAD
// GET all tender documents
router.get("/", getTenderDocuments);

// GET download tender document by ID
router.get("/download/:id", downloadTenderDocument);

// POST upload new tender document
router.post("/", handleDocumentUpload, createTenderDocument);

// PUT update tender document
=======
// GET all tender documents (PDF & Word)
router.get("/", getTenderDocuments);

// POST upload new tender document (PDF or Word)
router.post("/", handleDocumentUpload, createTenderDocument);

// PUT update tender document / title / section
>>>>>>> dae363b1b7ae9935b3dd913c8248a293f54633e2
router.put("/:id", handleDocumentUpload, updateTenderDocument);

// DELETE tender document
router.delete("/:id", deleteTenderDocument);

export default router;