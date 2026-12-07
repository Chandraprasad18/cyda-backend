import mongoose from "mongoose";

const tenderHeroSchema = new mongoose.Schema(
    {
        image: {
            type: String,
            default: "",
            trim: true
        },
        imageUrl: {
            type: String,
            default: "",
            trim: true
        },
        description: {
            type: String,
            default: "",
            trim: true
        }
    },
    {
        timestamps: true
    }
);

const TenderHero =
    mongoose.models.TenderHero ||
    mongoose.model("TenderHero", tenderHeroSchema);

export default TenderHero;