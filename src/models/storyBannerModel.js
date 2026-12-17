import mongoose from "mongoose";

const storyBannerCardSchema = new mongoose.Schema(
    {
        title: { type: String, trim: true, default: "" },
        pageName: { type: String, trim: true, default: "" },
        image: { type: String, trim: true, default: "" },
        coverImage: { type: String, trim: true, default: "" }
    },
    { _id: true }
);

const storyBannerSchema = new mongoose.Schema(
    {
        youthHeading: { type: String, trim: true, default: "Stories" },
        coverImage: { type: String, trim: true, default: "" },
        imageContentArray: { type: [storyBannerCardSchema], default: [] }
    },
    { timestamps: true }
);

const StoryBanner =
    mongoose.models.StoryBanner || mongoose.model("StoryBanner", storyBannerSchema);

export default StoryBanner;