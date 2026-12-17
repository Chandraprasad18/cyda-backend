import fs from "fs";
import path from "path";
import StoryBanner from "../models/storyBannerModel.js";

const baseUploadsDir = path.resolve(
    process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads")
);

const buildBannerUploadUrl = (req, relativeOrFilename) => {
    if (!relativeOrFilename) return "";
    const trimmed = String(relativeOrFilename).trim();
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
        return trimmed;
    }
    const clean = trimmed.replace(/^\/+/, "");
    const relPath = clean.startsWith("uploads/")
        ? clean
        : `uploads/story-banners/${clean}`;
    const baseUrl = `${req.protocol}://${req.get("host")}`;
    return `${baseUrl}/${relPath}`;
};

const removeOldBannerFile = (filePathOrUrl) => {
    if (!filePathOrUrl || typeof filePathOrUrl !== "string") return;
    if (filePathOrUrl.startsWith("http://") || filePathOrUrl.startsWith("https://")) return;

    const clean = filePathOrUrl.replace(/^\/+/, "");
    let targetPath;

    if (path.isAbsolute(clean)) {
        targetPath = clean;
    } else if (clean.startsWith("uploads/")) {
        targetPath = path.join(baseUploadsDir, clean.slice("uploads/".length));
    } else {
        targetPath = path.join(baseUploadsDir, "story-banners", clean);
    }

    if (fs.existsSync(targetPath)) {
        fs.unlink(targetPath, () => {});
    }
};

const parseBannerCards = (rawCards) => {
    if (rawCards === undefined || rawCards === null) return null;
    if (Array.isArray(rawCards)) return rawCards;
    if (typeof rawCards === "string") {
        try {
            const parsed = JSON.parse(rawCards);
            return Array.isArray(parsed) ? parsed : null;
        } catch {
            return null;
        }
    }
    return null;
};

const formatBannerResponse = (req, bannerDoc) => {
    const rawObj = bannerDoc.toObject();
    return {
        ...rawObj,
        coverImage: rawObj.coverImage
            ? buildBannerUploadUrl(req, rawObj.coverImage)
            : "",
        imageContentArray: Array.isArray(rawObj.imageContentArray)
            ? rawObj.imageContentArray.map((item) => ({
                  ...item,
                  image: item.image ? buildBannerUploadUrl(req, item.image) : "",
                  coverImage: item.coverImage
                      ? buildBannerUploadUrl(req, item.coverImage)
                      : ""
              }))
            : []
    };
};

const normalizeCardList = (cards) =>
    cards.map((card) => ({
        title: typeof card?.title === "string" ? card.title.trim() : "",
        pageName: typeof card?.pageName === "string" ? card.pageName.trim() : "",
        image: typeof card?.image === "string" ? card.image.trim() : "",
        coverImage: typeof card?.coverImage === "string" ? card.coverImage.trim() : ""
    }));

const pickUploadedFile = (req, fieldNames = []) => {
    const filesList = Array.isArray(req.files)
        ? req.files
        : req.file
          ? [req.file]
          : [];

    if (fieldNames.length > 0) {
        const matched = filesList.find((f) => fieldNames.includes(f.fieldname));
        if (matched) return matched;
    }

    return (
        filesList.find((f) =>
            ["coverImage", "banner", "bannerImage", "image", "file"].includes(f.fieldname)
        ) || filesList[0] || null
    );
};

// GET all or latest story banner
export const getStoryBanner = async (req, res) => {
    try {
        let bannerDoc = await StoryBanner.findOne().sort({ updatedAt: -1 });
        if (!bannerDoc) {
            bannerDoc = await StoryBanner.create({
                youthHeading: "Stories",
                coverImage: "",
                imageContentArray: []
            });
        }

        return res.status(200).json({
            success: true,
            data: formatBannerResponse(req, bannerDoc)
        });
    } catch (error) {
        console.error("Error in getStoryBanner:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch story banner data",
            error: error.message
        });
    }
};

// GET single story banner by ID
export const getStoryBannerById = async (req, res) => {
    try {
        const bannerDoc = await StoryBanner.findById(req.params.id);
        if (!bannerDoc) {
            return res.status(404).json({
                success: false,
                message: "Story banner not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: formatBannerResponse(req, bannerDoc)
        });
    } catch (error) {
        console.error("Error in getStoryBannerById:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch story banner by ID",
            error: error.message
        });
    }
};

// CREATE new story banner document
export const createStoryBanner = async (req, res) => {
    try {
        const uploadedBanner = pickUploadedFile(req);
        const storedCover = uploadedBanner
            ? `uploads/story-banners/${uploadedBanner.filename}`
            : typeof req.body?.coverImage === "string"
              ? req.body.coverImage.trim()
              : "";

        const parsedCards = parseBannerCards(req.body?.imageContentArray);

        const createdDoc = await StoryBanner.create({
            youthHeading:
                typeof req.body?.youthHeading === "string" && req.body.youthHeading.trim()
                    ? req.body.youthHeading.trim()
                    : "Stories",
            coverImage: storedCover,
            imageContentArray: parsedCards ? normalizeCardList(parsedCards) : []
        });

        return res.status(201).json({
            success: true,
            message: "Story banner created successfully",
            data: formatBannerResponse(req, createdDoc)
        });
    } catch (error) {
        console.error("Error in createStoryBanner:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create story banner",
            error: error.message
        });
    }
};

// EDIT / UPDATE story banner (by :id or latest document)
export const updateStoryBanner = async (req, res) => {
    try {
        const bannerDoc = req.params?.id
            ? await StoryBanner.findById(req.params.id)
            : await StoryBanner.findOne().sort({ updatedAt: -1 });

        if (!bannerDoc) {
            return res.status(404).json({
                success: false,
                message: "Story banner not found"
            });
        }

        const uploadedBanner = pickUploadedFile(req);
        if (uploadedBanner) {
            const storedRelPath = `uploads/story-banners/${uploadedBanner.filename}`;
            if (bannerDoc.coverImage && bannerDoc.coverImage !== storedRelPath) {
                removeOldBannerFile(bannerDoc.coverImage);
            }
            bannerDoc.coverImage = storedRelPath;
        } else if (
            typeof req.body?.coverImage === "string" &&
            req.body.coverImage.trim() !== ""
        ) {
            const nextCover = req.body.coverImage.trim();
            if (bannerDoc.coverImage && bannerDoc.coverImage !== nextCover) {
                removeOldBannerFile(bannerDoc.coverImage);
            }
            bannerDoc.coverImage = nextCover;
        }

        if (typeof req.body?.youthHeading === "string") {
            bannerDoc.youthHeading = req.body.youthHeading.trim();
        }

        const parsedCards = parseBannerCards(req.body?.imageContentArray);
        if (parsedCards) {
            bannerDoc.imageContentArray = normalizeCardList(parsedCards);
        }

        await bannerDoc.save();

        return res.status(200).json({
            success: true,
            message: "Story banner updated successfully",
            data: formatBannerResponse(req, bannerDoc)
        });
    } catch (error) {
        console.error("Error in updateStoryBanner:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update story banner",
            error: error.message
        });
    }
};

// UPSERT (create if none exists, otherwise update)
export const upsertStoryBanner = async (req, res) => {
    try {
        const existingDoc = await StoryBanner.findOne().sort({ updatedAt: -1 });
        if (!existingDoc || req.body?.createNew === true || req.body?.createNew === "true") {
            return createStoryBanner(req, res);
        }
        return updateStoryBanner(req, res);
    } catch (error) {
        console.error("Error in upsertStoryBanner:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to save story banner",
            error: error.message
        });
    }
};

// DELETE story banner document (by :id or latest document)
export const deleteStoryBanner = async (req, res) => {
    try {
        const bannerDoc = req.params?.id
            ? await StoryBanner.findByIdAndDelete(req.params.id)
            : await StoryBanner.findOneAndDelete({}, { sort: { updatedAt: -1 } });

        if (!bannerDoc) {
            return res.status(404).json({
                success: false,
                message: "Story banner not found"
            });
        }

        if (bannerDoc.coverImage) {
            removeOldBannerFile(bannerDoc.coverImage);
        }

        if (Array.isArray(bannerDoc.imageContentArray)) {
            for (const card of bannerDoc.imageContentArray) {
                if (card?.image) removeOldBannerFile(card.image);
                if (card?.coverImage) removeOldBannerFile(card.coverImage);
            }
        }

        return res.status(200).json({
            success: true,
            message: "Story banner deleted successfully",
            data: { _id: bannerDoc._id }
        });
    } catch (error) {
        console.error("Error in deleteStoryBanner:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete story banner",
            error: error.message
        });
    }
};

// DELETE a single card from imageContentArray by cardId or cardIndex
export const deleteStoryBannerCard = async (req, res) => {
    try {
        const bannerDoc = req.params?.id
            ? await StoryBanner.findById(req.params.id)
            : await StoryBanner.findOne().sort({ updatedAt: -1 });

        if (!bannerDoc) {
            return res.status(404).json({
                success: false,
                message: "Story banner not found"
            });
        }

        const { cardId, cardIndex } = req.params;
        let removedCard = null;

        if (cardId) {
            const idx = bannerDoc.imageContentArray.findIndex(
                (item) => String(item._id) === String(cardId)
            );
            if (idx === -1) {
                return res.status(404).json({
                    success: false,
                    message: "Banner card not found"
                });
            }
            [removedCard] = bannerDoc.imageContentArray.splice(idx, 1);
        } else if (cardIndex !== undefined) {
            const idx = Number(cardIndex);
            if (Number.isNaN(idx) || idx < 0 || idx >= bannerDoc.imageContentArray.length) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid banner card index"
                });
            }
            [removedCard] = bannerDoc.imageContentArray.splice(idx, 1);
        } else {
            return res.status(400).json({
                success: false,
                message: "cardId or cardIndex is required"
            });
        }

        if (removedCard?.image) removeOldBannerFile(removedCard.image);
        if (removedCard?.coverImage) removeOldBannerFile(removedCard.coverImage);

        await bannerDoc.save();

        return res.status(200).json({
            success: true,
            message: "Banner card deleted successfully",
            data: formatBannerResponse(req, bannerDoc)
        });
    } catch (error) {
        console.error("Error in deleteStoryBannerCard:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete banner card",
            error: error.message
        });
    }
};