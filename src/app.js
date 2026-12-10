<<<<<<< HEAD
=======

>>>>>>> dae363b1b7ae9935b3dd913c8248a293f54633e2
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import authRoutes from "./routes/auth.routes.js";
import approachRoutes from "./routes/approachRoutes.js";
import youthRouter from "./routes/youthRoutes.js";
import adolescentRouter from "./routes/adolescentRoutes.js";
import aboutHeroRouter from "./routes/aboutHeroRoutes.js";
import reportsHeroRouter from "./routes/reportsHeroRoutes.js";
import reportSectionRouter from "./routes/reportSectionRoutes.js";
import reportItemRoutes from "./routes/reportsitemsroutes.js";
import policyItemsRoutes from "./routes/policyItemsRoutes.js";
import footerRoutes from "./routes/footerRoutes.js";
import getInvolvedRoutes from "./routes/getInvolvedRoutes.js";
import socialChangeRoutes from "./routes/socialChangeRoutes.js";
import visionMissionRoutes from "./routes/VisionMissionRouter.js";
import impactRoutes from "./routes/impactRoutes.js";
import partnerRoutes from "./routes/partnerRoutes.js";
import ApproachPagesRoute from "./routes/ApproachPageRoutes.js";
import contactRouter from "./routes/contactformroutes.js";
import bePartnerRoutes from "./routes/bepartnerroutes.js";
import beVolunteerRoutes from "./routes/BeVolunteerRoutes.js";
import beInternRoutes from "./routes/beInternRoutes.js";
import vendorRoutes from "./routes/vendorRoutes.js";
import storyRoutes from "./routes/storyRoutes.js";
import getRoutes from "./routes/getRoutes.js";
import donateRoutes from "./routes/donateRoutes.js";
import heroRouter from "./routes/heroroutes.js";
import storyHeroRoutes from "./routes/storyHeroRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import teamRoutes from "./routes/teamRoutes.js";
import heroMainRoutes from "./routes/heroMainRoutes.js";
import NewProgramRoutes from "./routes/NewProgramRoutes.js";
import categoryRoutes from "./routes/Newroutes.js";

<<<<<<< HEAD
import trendersHeroRoutes from "./routes/trendersHeroRoutes.js";
import tenderDocumentRoutes from "./routes/tenderDocumentRoutes.js";

=======

// import trendersHeroRoutes from "./routes/trendersHeroRoutes.js;"
import trendersHeroRoutes from "./routes/trendersHeroRoutes.js";
import tenderDocumentRoutes from "./routes/tenderDocumentRoutes.js";


>>>>>>> dae363b1b7ae9935b3dd913c8248a293f54633e2
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
<<<<<<< HEAD

=======
>>>>>>> dae363b1b7ae9935b3dd913c8248a293f54633e2
app.set("trust proxy", 1);

// =====================================================
// CORS
// =====================================================
const allowedOrigins = new Set([
  "http://localhost:3000",
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  "https://cydaindia.org",
  "https://www.cydaindia.org",
]);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
<<<<<<< HEAD

      // Keep existing permissive CORS behaviour.
=======
>>>>>>> dae363b1b7ae9935b3dd913c8248a293f54633e2
      return callback(null, true);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// =====================================================
// HELMET, COMPRESSION & BODY PARSER
// =====================================================
app.use(
  helmet({
<<<<<<< HEAD
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
=======
    crossOriginResourcePolicy: { policy: "cross-origin" },
>>>>>>> dae363b1b7ae9935b3dd913c8248a293f54633e2
  })
);

app.use(compression());
<<<<<<< HEAD

=======
>>>>>>> dae363b1b7ae9935b3dd913c8248a293f54633e2
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));

// =====================================================
<<<<<<< HEAD
// UPLOADS DIRECTORY
// IMPORTANT: All upload routes must use this same directory.
// On Render, set UPLOADS_DIR to your Persistent Disk path.
// =====================================================
const UPLOADS_PATH = path.resolve(
  process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads")
);

const TENDER_DOCS_PATH = path.join(
  UPLOADS_PATH,
  "tenders",
  "docs"
);

const TENDER_HERO_PATH = path.join(
  UPLOADS_PATH,
  "tenders",
  "hero"
);

fs.mkdirSync(UPLOADS_PATH, { recursive: true });
fs.mkdirSync(TENDER_DOCS_PATH, { recursive: true });
fs.mkdirSync(TENDER_HERO_PATH, { recursive: true });

console.log("--------------------------------");
console.log("BACKEND DIRECTORY:", process.cwd());
console.log("STATIC UPLOADS PATH:", UPLOADS_PATH);
console.log("TENDER DOCS PATH:", TENDER_DOCS_PATH);
console.log("TENDER HERO PATH:", TENDER_HERO_PATH);
console.log("--------------------------------");

// =====================================================
// STATIC UPLOADS ROUTE
// Example: /uploads/tenders/docs/example.pdf
// =====================================================
app.use(
  "/uploads",
  express.static(UPLOADS_PATH, {
    fallthrough: true,
    index: false,
    dotfiles: "deny",
=======
// UPLOADS FOLDER & STATIC ROUTE
// =====================================================
const UPLOADS_PATH = path.resolve(process.cwd(), "uploads");

if (!fs.existsSync(UPLOADS_PATH)) {
  fs.mkdirSync(UPLOADS_PATH, { recursive: true });
}

console.log("STATIC UPLOADS PATH:", UPLOADS_PATH);

app.use(
  "/uploads",
  express.static(UPLOADS_PATH, {
>>>>>>> dae363b1b7ae9935b3dd913c8248a293f54633e2
    setHeaders: (res) => {
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      res.setHeader("Access-Control-Allow-Origin", "*");
    },
  })
);

// =====================================================
<<<<<<< HEAD
// TENDER FILE CHECK ROUTE
// Example: /api/tenders/check-file?file=example.pdf
// =====================================================
app.get("/api/tenders/check-file", (req, res) => {
  const fileName = path.basename(String(req.query.file || ""));

  if (!fileName) {
    return res.status(400).json({
      success: false,
      message: "Please provide a file name.",
    });
  }

  const filePath = path.join(TENDER_DOCS_PATH, fileName);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({
      success: false,
      message: "Tender document not found on the backend.",
      fileName,
      expectedPath: filePath,
    });
  }

  return res.status(200).json({
    success: true,
    message: "Tender document exists.",
    fileName,
    fileUrl: `/uploads/tenders/docs/${encodeURIComponent(fileName)}`,
  });
});

// =====================================================
=======
>>>>>>> dae363b1b7ae9935b3dd913c8248a293f54633e2
// ROUTES MOUNTING
// =====================================================
app.use("/api/stories", storyRoutes);
app.use("/api/pages/approach", approachRoutes);
app.use("/api/admin", authRoutes);
app.use("/api/pages/youth", youthRouter);
app.use("/api/adolescent", adolescentRouter);
app.use("/api/about-hero", aboutHeroRouter);
app.use("/api/reports-hero", reportsHeroRouter);
app.use("/api/reportsection", reportSectionRouter);
app.use("/api/reportsectionitem", reportItemRoutes);
app.use("/api/policies", policyItemsRoutes);
app.use("/api/footer", footerRoutes);
app.use("/api/get-involved", getInvolvedRoutes);
app.use("/api/socialchange", socialChangeRoutes);
app.use("/api/vision-mission", visionMissionRoutes);
app.use("/api/impact", impactRoutes);
app.use("/api/partners", partnerRoutes);
app.use("/api/pages/approachpages", ApproachPagesRoute);
app.use("/api/contact", contactRouter);
app.use("/api/partner", bePartnerRoutes);
app.use("/api/bevolunteer", beVolunteerRoutes);
app.use("/api/beintern", beInternRoutes);
app.use("/api/default-data", getRoutes);
app.use("/api/donate", donateRoutes);
app.use("/api/contact-categories", heroRouter);
app.use("/api/story-hero", storyHeroRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/team", teamRoutes);
app.use("/api/heromain", heroMainRoutes);
app.use("/api/newprograms", NewProgramRoutes);
app.use("/api/content", categoryRoutes);
<<<<<<< HEAD

// =====================================================
// TENDERS ROUTES
// =====================================================
app.use("/api/tenders/hero", trendersHeroRoutes);
app.use("/api/tenders/documents", tenderDocumentRoutes);

// =====================================================
// VENDOR CATCH-ALL ROUTE
// Keep this AFTER all specific API routes.
// =====================================================
app.use("/api", vendorRoutes);

// =====================================================
// ROOT ROUTE
// =====================================================
=======
// app.use("/api/tenders/hero",trendersHeroRoutes);
app.use("/api/tenders/hero", trendersHeroRoutes);
app.use("/api/tenders/documents", tenderDocumentRoutes);


// =====================================================
// TENDER HERO ROUTE — KEEP BEFORE /api/tenders
// =====================================================


// =====================================================
// VENDOR CATCH-ALL ROUTE — KEEP AFTER SPECIFIC ROUTES
// =====================================================
app.use("/api", vendorRoutes);

>>>>>>> dae363b1b7ae9935b3dd913c8248a293f54633e2
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is running...",
  });
});

// =====================================================
// 404 HANDLER
// =====================================================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    method: req.method,
    path: req.originalUrl,
  });
});

// =====================================================
// GLOBAL ERROR HANDLER
// =====================================================
app.use((err, req, res, next) => {
  console.error("================================");
  console.error("SERVER ERROR");
  console.error(err);
  console.error("================================");

  const statusCode = err.status || err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

// =====================================================
// SERVER LISTEN
// =====================================================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server is running successfully on port ${PORT}`);
});

<<<<<<< HEAD
export default app;
=======
export default app;
>>>>>>> dae363b1b7ae9935b3dd913c8248a293f54633e2
