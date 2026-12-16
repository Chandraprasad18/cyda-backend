import fs from "fs";
import path from "path";
import mongoose from "mongoose";

import TenderDocument, { resolveSection } from "../models/tenderDocumentModel.js";

const UPLOADS_ROOT = path.resolve(
    process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads")
);

const DOCS_FOLDER = UPLOADS_ROOT;
const DOCS_URL_PREFIX = "/uploads/";

const MIME_BY_EXT = {
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp"
};

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const resolveExistingDiskPath = async (fileUrl) => {
    if (typeof fileUrl !== "string" || !fileUrl.trim()) return null;

    let cleanUrl = fileUrl.trim();

    if (/^https?:\/\//i.test(cleanUrl)) {
        try {
            cleanUrl = new URL(cleanUrl).pathname;
        } catch {
            return null;
        }
    }

    if (!cleanUrl.startsWith("/")) {
        cleanUrl = `/${cleanUrl}`;
    }

    if (!cleanUrl.startsWith(DOCS_URL_PREFIX)) return null;

    const relativePart = cleanUrl.slice(DOCS_URL_PREFIX.length).replace(/^\/+/, "");
    if (!relativePart || relativePart.includes("..")) return null;

    const rootResolved = path.resolve(DOCS_FOLDER);
    const candidates = [];

    const directCandidate = path.resolve(rootResolved, relativePart);
    if (directCandidate.startsWith(`${rootResolved}${path.sep}`)) {
        candidates.push(directCandidate);
    }

    const baseName = path.basename(relativePart);
    if (baseName) {
        const flatCandidate = path.resolve(rootResolved, baseName);
        if (
            flatCandidate.startsWith(`${rootResolved}${path.sep}`) &&
            !candidates.includes(flatCandidate)
        ) {
            candidates.push(flatCandidate);
        }
    }

    for (const candidate of candidates) {
        try {
            await fs.promises.access(candidate, fs.constants.R_OK);
            return candidate;
        } catch {
            // Try next candidate path
        }
    }

    return candidates[0] || null;
};

const removeFileSafely = (filePath) => {
    if (!filePath) return;

    fs.unlink(filePath, (err) => {
        if (err && err.code !== "ENOENT") {
            console.error("Failed to remove tender document:", filePath, err);
        }
    });
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const sanitizeDownloadName = (rawName, fallbackExt = ".pdf") => {
    const cleaned = path
        .basename(rawName || "document")
        .replace(/["\r\n/\\]/g, "_")
        .trim();

    if (!cleaned) {
        return `document${fallbackExt}`;
    }

    const ext = path.extname(cleaned).toLowerCase();
    return MIME_BY_EXT[ext] ? cleaned : `${cleaned}${fallbackExt}`;
};

const formatDocument = (doc) => {
    const { section, isCustom } = resolveSection(doc.section);

    return {
        _id: doc._id,
        section,
        sectionTitle: section,
        sectionHeading: isCustom ? section : "",
        heading: section,
        isNewEntry: isCustom,
        title: doc.title,
        subHeading: doc.title,
        year: doc.title,
        fileName: doc.fileName,
        originalName: doc.originalName,
        fileUrl: doc.fileUrl,
        reportLink: doc.fileUrl,
        fileSize: doc.fileSize,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt
    };
};

export const getTenderDocuments = async (req, res) => {
    try {
        const filter = {};

        if (req.query?.section) {
            const { section } = resolveSection(req.query.section);
            filter.section = new RegExp(`^${escapeRegex(section)}$`, "i");
        }

        const docs = await TenderDocument.find(filter).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message: "Tender documents fetched successfully",
            data: docs.map(formatDocument)
        });
    } catch (error) {
        console.error("Get Tender Documents Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch tender documents",
            error: error.message
        });
    }
};

export const downloadTenderDocument = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid tender document ID"
            });
        }

        const doc = await TenderDocument.findById(id);

        if (!doc) {
            return res.status(404).json({
                success: false,
                message: "Tender document not found in database"
            });
        }

        const diskPath = await resolveExistingDiskPath(doc.fileUrl);

        if (!diskPath) {
            return res.status(404).json({
                success: false,
                message: "Invalid document storage path."
            });
        }

        try {
            await fs.promises.access(diskPath, fs.constants.R_OK);
        } catch {
            console.error("Tender file missing:", {
                id: doc._id,
                fileUrl: doc.fileUrl,
                expectedPath: diskPath,
                uploadsRoot: DOCS_FOLDER
            });

            return res.status(404).json({
                success: false,
                message: "Document file not found in persistent storage. Please verify storage configuration."
            });
        }

        const diskExt = path.extname(diskPath).toLowerCase();
        const fallbackExt = MIME_BY_EXT[diskExt] ? diskExt : ".pdf";
        const downloadName = sanitizeDownloadName(
            doc.originalName || doc.fileName || doc.title,
            fallbackExt
        );
        const contentType =
            MIME_BY_EXT[path.extname(downloadName).toLowerCase()] ||
            MIME_BY_EXT[fallbackExt] ||
            "application/octet-stream";

        res.setHeader("Content-Type", contentType);

        return res.download(diskPath, downloadName, (err) => {
            if (err) {
                console.error("Document download error:", err);
                if (!res.headersSent) {
                    res.status(500).json({
                        success: false,
                        message: "Error downloading document."
                    });
                }
            }
        });
    } catch (error) {
        console.error("Download Tender Document Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to download tender document",
            error: error.message
        });
    }
};

export const createTenderDocument = async (req, res) => {
    const uploadedDiskPath = req.file?.path || null;

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a PDF, Word, or Image file."
            });
        }

        const rawTitle = (
            req.body?.subHeading ||
            req.body?.subheading ||
            req.body?.title ||
            req.body?.year ||
            ""
        ).trim();

        const fallbackTitle = path.basename(
            req.file.originalname,
            path.extname(req.file.originalname)
        );
        const title = rawTitle || fallbackTitle;

        const rawSectionInput =
            req.body?.heading ||
            req.body?.section ||
            req.body?.sectionTitle ||
            req.body?.sectionName ||
            "tender";

        const { section, isCustom } = resolveSection(rawSectionInput);
        const fileUrl = `${DOCS_URL_PREFIX}${req.file.filename}`;

        const created = await TenderDocument.create({
            section,
            sectionHeading: isCustom ? section : "",
            isNewEntry: isCustom,
            title,
            fileName: req.file.filename,
            originalName: req.file.originalname,
            fileUrl,
            fileSize: req.file.size || 0
        });

        return res.status(201).json({
            success: true,
            message: "Tender document uploaded successfully",
            data: formatDocument(created)
        });
    } catch (error) {
        console.error("Create Tender Document Error:", error);
        removeFileSafely(uploadedDiskPath);
        return res.status(500).json({
            success: false,
            message: "Failed to upload tender document",
            error: error.message
        });
    }
};

export const updateTenderDocument = async (req, res) => {
    const uploadedDiskPath = req.file?.path || null;

    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            removeFileSafely(uploadedDiskPath);
            return res.status(400).json({
                success: false,
                message: "Invalid tender document ID"
            });
        }

        const existing = await TenderDocument.findById(id);

        if (!existing) {
            removeFileSafely(uploadedDiskPath);
            return res.status(404).json({
                success: false,
                message: "Tender document not found"
            });
        }

        const updatePayload = {};

        const nextTitle =
            req.body?.subHeading ??
            req.body?.subheading ??
            req.body?.title ??
            req.body?.year;

        if (typeof nextTitle === "string" && nextTitle.trim()) {
            updatePayload.title = nextTitle.trim();
        }

        const rawSectionInput =
            req.body?.heading ??
            req.body?.section ??
            req.body?.sectionTitle ??
            req.body?.sectionName;

        if (typeof rawSectionInput === "string" && rawSectionInput.trim()) {
            const { section, isCustom } = resolveSection(rawSectionInput);
            updatePayload.section = section;
            updatePayload.sectionHeading = isCustom ? section : "";
            updatePayload.isNewEntry = isCustom;
        }

        const oldDiskPath = await resolveExistingDiskPath(existing.fileUrl);

        if (req.file) {
            updatePayload.fileName = req.file.filename;
            updatePayload.originalName = req.file.originalname;
            updatePayload.fileUrl = `${DOCS_URL_PREFIX}${req.file.filename}`;
            updatePayload.fileSize = req.file.size || 0;
        }

        const updated = await TenderDocument.findByIdAndUpdate(
            id,
            { $set: updatePayload },
            { new: true, runValidators: true }
        );

        if (req.file && oldDiskPath && oldDiskPath !== req.file.path) {
            removeFileSafely(oldDiskPath);
        }

        return res.status(200).json({
            success: true,
            message: "Tender document updated successfully",
            data: formatDocument(updated)
        });
    } catch (error) {
        console.error("Update Tender Document Error:", error);
        removeFileSafely(uploadedDiskPath);
        return res.status(500).json({
            success: false,
            message: "Failed to update tender document",
            error: error.message
        });
    }
};

export const deleteTenderDocument = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid tender document ID"
            });
        }

        const deleted = await TenderDocument.findByIdAndDelete(id);

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Tender document not found"
            });
        }

        removeFileSafely(await resolveExistingDiskPath(deleted.fileUrl));

        return res.status(200).json({
            success: true,
            message: "Tender document deleted successfully",
            data: { _id: deleted._id }
        });
    } catch (error) {
        console.error("Delete Tender Document Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete tender document",
            error: error.message
        });
    }
};