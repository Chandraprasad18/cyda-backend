
import mongoose from "mongoose";

export const TENDER_SECTIONS = [
    "tender",
    "hammiyala",
    "fdp"
];

const tenderDocumentSchema = new mongoose.Schema(
    {
        section: {
            type: String,
            enum: TENDER_SECTIONS,
            default: "tender",
            index: true
        },

        title: {
            type: String,
            required: [true, "Document title is required"],
            trim: true
        },

        fileName: {
            type: String,
            required: true,
            trim: true
        },

        originalName: {
            type: String,
            required: true,
            trim: true
        },

        fileUrl: {
            type: String,
            required: true,
            trim: true
        },

        fileSize: {
            type: Number,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

const TenderDocument =
    mongoose.models.TenderDocument ||
    mongoose.model("TenderDocument", tenderDocumentSchema);

export default TenderDocument;
