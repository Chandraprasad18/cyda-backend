import fs from "fs";
import path from "path";
import TenderDocument, { TENDER_SECTIONS } from "../models/tenderDocumentModel.js";

const DOCS_URL_PREFIX = "/uploads/tenders/docs/";

const toDiskPath = (fileUrl) => {
    if (!fileUrl || !fileUrl.startsWith(DOCS_URL_PREFIX)) {
        return null;
    }
    const cleanPath = fileUrl.replace(/^\/+/, "");
    return path.join(process.cwd(), cleanPath);
};

const removeFileSafely = (filePath) => {
    if (!filePath) return;

    fs.unlink(filePath, (err) => {
        if (err && err.code !== "ENOENT") {
            console.error("Failed to remove tender document:", filePath, err);
        }
    });
};

const normalizeSection = (rawSection) => {
    if (!rawSection || typeof rawSection !== "string") return "tender";
    const value = rawSection.trim().toLowerCase();
    return TENDER_SECTIONS.includes(value) ? value : "tender";
};

const formatDocument = (doc) => ({
    _id: doc._id,
    section: doc.section,
    title: doc.title,
    // Keep "year" alias so frontend items ({ year, reportLink }) work seamlessly
    year: doc.title,
    fileName: doc.fileName,
    originalName: doc.originalName,
    fileUrl: doc.fileUrl,
    reportLink: doc.fileUrl,
    fileSize: doc.fileSize,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
});

// GET: Fetch all tender documents (PDF & Word) (optional ?section=tender|hammiyala|fdp)
export const getTenderDocuments = async (req, res) => {
    try {
        const filter = {};
        if (req.query?.section) {
            filter.section = normalizeSection(req.query.section);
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

// POST: Upload / Create a new tender document (PDF or Word)
export const createTenderDocument = async (req, res) => {
    const uploadedDiskPath = req.file?.path || null;

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a PDF or Word (.doc / .docx) file to upload."
            });
        }

        const rawTitle = (req.body?.title || req.body?.year || "").trim();
        const fallbackTitle = path.basename(
            req.file.originalname,
            path.extname(req.file.originalname)
        );
        const title = rawTitle || fallbackTitle;
        const section = normalizeSection(req.body?.section);
        const fileUrl = `${DOCS_URL_PREFIX}${req.file.filename}`;

        const created = await TenderDocument.create({
            section,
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

// PUT: Update title / section / file (PDF or Word) of an existing tender document
export const updateTenderDocument = async (req, res) => {
    const uploadedDiskPath = req.file?.path || null;

    try {
        const { id } = req.params;
        const existing = await TenderDocument.findById(id);

        if (!existing) {
            removeFileSafely(uploadedDiskPath);
            return res.status(404).json({
                success: false,
                message: "Tender document not found"
            });
        }

        const updatePayload = {};

        if (typeof req.body?.title === "string" && req.body.title.trim()) {
            updatePayload.title = req.body.title.trim();
        } else if (typeof req.body?.year === "string" && req.body.year.trim()) {
            updatePayload.title = req.body.year.trim();
        }

        if (req.body?.section) {
            updatePayload.section = normalizeSection(req.body.section);
        }

        const oldDiskPath = toDiskPath(existing.fileUrl);

        if (req.file) {
            updatePayload.fileName = req.file.filename;
            updatePayload.originalName = req.file.originalname;
            updatePayload.fileUrl = `${DOCS_URL_PREFIX}${req.file.filename}`;
            updatePayload.fileSize = req.file.size || 0;
        }

        const updated = await TenderDocument.findByIdAndUpdate(
            id,
            { $set: updatePayload },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (req.file && oldDiskPath && oldDiskPath !== uploadedDiskPath) {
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

// DELETE: Delete a tender document and remove its file (PDF or Word)
export const deleteTenderDocument = async (req, res) => {
    try {
        const { id } = req.params;
        const deleted = await TenderDocument.findByIdAndDelete(id);

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Tender document not found"
            });
        }

        removeFileSafely(toDiskPath(deleted.fileUrl));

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