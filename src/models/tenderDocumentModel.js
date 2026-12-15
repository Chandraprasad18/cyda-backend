import mongoose from "mongoose";

export const TENDER_SECTIONS = ["tender", "hammiyala", "fdp"];

const cleanText = (value) =>
    (value || "").toString().replace(/\s+/g, " ").trim();

// EXACT aliases only (same as frontend Tenders.jsx)
const PRESET_ALIASES = {
    tender: [
        "tender",
        "tenders",
        "tender documents",
        "tender document"
    ],
    hammiyala: [
        "hammiyala",
        "hammiyala madikeri tender documents"
    ],
    fdp: [
        "fdp",
        "fdp – smart classrooms, schools and anganwadis development project (education)",
        "fdp - smart classrooms, schools and anganwadis development project (education)"
    ]
};

/**
 * Raw heading text -> { section, isCustom }
 * - Exact preset match  -> preset key (tender / hammiyala / fdp)
 * - Anything else       -> the typed heading is kept as it is (NEW heading)
 */
export const resolveSection = (rawSection) => {
    const cleaned = cleanText(rawSection);

    if (!cleaned) {
        return { section: "tender", isCustom: false };
    }

    const lower = cleaned.toLowerCase();

    for (const [key, aliases] of Object.entries(PRESET_ALIASES)) {
        if (aliases.includes(lower)) {
            return { section: key, isCustom: false };
        }
    }

    return { section: cleaned, isCustom: true };
};

const tenderDocumentSchema = new mongoose.Schema(
    {
        section: {
            type: String,
            trim: true,
            default: "tender",
            index: true
        },

        sectionHeading: {
            type: String,
            trim: true,
            default: ""
        },

        isNewEntry: {
            type: Boolean,
            default: false,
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

tenderDocumentSchema.pre("save", function () {
    const { section, isCustom } = resolveSection(this.section);

    this.section = section;
    this.isNewEntry = isCustom;
    this.sectionHeading = isCustom ? section : "";
});

const TenderDocument =
    mongoose.models.TenderDocument ||
    mongoose.model("TenderDocument", tenderDocumentSchema);

export default TenderDocument;