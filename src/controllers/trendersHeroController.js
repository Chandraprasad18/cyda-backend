import fs from "fs";
import path from "path";
import TenderHero from "../models/trendersHeroModel.js";

const uploadsDir = path.resolve(
    process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads")
);

const removeFileSafely = (filePath) => {
    if (!filePath) return;

    fs.unlink(filePath, (err) => {
        if (err && err.code !== "ENOENT") {
            console.error("Failed to delete file:", filePath, err);
        }
    });
};

const toDiskPath = (relativeUrl) => {
    if (typeof relativeUrl !== "string" || !relativeUrl.startsWith("/uploads/")) {
        return null;
    }
    const filename = path.basename(relativeUrl);
    if (!filename || filename !== relativeUrl.slice("/uploads/".length)) {
        return null;
    }
    return path.join(uploadsDir, filename);
};

const formatHero = (banner) => {
    if (!banner) return null;

    return {
        _id: banner._id,
        image: banner.image || "",
        imageUrl: banner.imageUrl || banner.image || "",
        description: banner.description || "",
        updatedAt: banner.updatedAt
    };
};

// GET: Fetch current Tender Hero Banner & Description
export const getTenderHero = async (req, res) => {
    try {
        const banner = await TenderHero.findOne().sort({ updatedAt: -1 });

        return res.status(200).json({
            success: true,
            message: banner
                ? "Tender hero fetched successfully"
                : "No tender hero data uploaded yet",
            data: formatHero(banner)
        });
    } catch (error) {
        console.error("Get Tender Hero Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch tender hero",
            error: error.message
        });
    }
};

// POST: Upload / Update Tender Hero Banner and/or Description
export const updateTenderHero = async (req, res) => {
    const uploadedDiskPath = req.file?.path || null;

    try {
        const hasImage = Boolean(req.file);
        const hasDescription = typeof req.body?.description === "string";

        if (!hasImage && !hasDescription) {
            return res.status(400).json({
                success: false,
                message: "Please provide a banner image or description to update."
            });
        }

        const existingBanner = await TenderHero.findOne().sort({ updatedAt: -1 });
        const updateFields = {};

        if (hasImage) {
            const newImageUrl = `/uploads/${req.file.filename}`;
            updateFields.image = newImageUrl;
            updateFields.imageUrl = newImageUrl;
        }

        if (hasDescription) {
            updateFields.description = req.body.description.trim();
        }

        const banner = await TenderHero.findOneAndUpdate(
            {},
            { $set: updateFields },
            {
                returnDocument: "after",
                upsert: true,
                runValidators: true,
                sort: { updatedAt: -1 }
            }
        );

        if (hasImage) {
            const oldDiskPath = toDiskPath(existingBanner?.imageUrl);
            if (oldDiskPath && oldDiskPath !== uploadedDiskPath) {
                removeFileSafely(oldDiskPath);
            }
        }

        return res.status(200).json({
            success: true,
            message: hasImage
                ? "Tender banner updated successfully."
                : "Tender description updated successfully.",
            data: formatHero(banner)
        });
    } catch (error) {
        console.error("Update Tender Hero Error:", error);
        removeFileSafely(uploadedDiskPath);

        return res.status(500).json({
            success: false,
            message: "Failed to update tender hero",
            error: error.message
        });
    }
};