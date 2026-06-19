import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import axios from "axios";
import session from "express-session";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import fs from "fs";
import os from "os";
import multer from "multer";
import { OfficeParser } from "officeparser";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
// @ts-ignore
const pdfParseModule = require("pdf-parse");
let pdfParse: any = null;
try {
  if (typeof pdfParseModule === "function") {
    pdfParse = pdfParseModule;
  } else if (pdfParseModule && typeof pdfParseModule.default === "function") {
    pdfParse = pdfParseModule.default;
  } else if (pdfParseModule && typeof pdfParseModule.pdf === "function") {
    pdfParse = pdfParseModule.pdf;
  } else {
    console.error("DEBUG: pdfParseModule is of type", typeof pdfParseModule, pdfParseModule ? Object.keys(pdfParseModule) : "null");
  }
} catch (e: any) {
  console.error("DEBUG: Failed to resolve pdf-parse exports:", e);
}

dotenv.config();

declare module 'express-session' {
  interface SessionData {
    googleAccessToken?: string;
    googleRefreshToken?: string;
  }
}

async function startServer() {
  if (typeof pdfParse !== "function") {
    try {
      const parsedEsm = await import("pdf-parse") as any;
      if (typeof parsedEsm === "function") {
        pdfParse = parsedEsm;
      } else if (parsedEsm && typeof parsedEsm.default === "function") {
        pdfParse = parsedEsm.default;
      } else if (parsedEsm && typeof parsedEsm.pdf === "function") {
        pdfParse = parsedEsm.pdf;
      } else {
        // Many packages have default exports or special fields
        const keys = parsedEsm ? Object.keys(parsedEsm) : [];
        for (const key of keys) {
          if (typeof (parsedEsm as any)[key] === "function") {
            pdfParse = (parsedEsm as any)[key];
            break;
          }
        }
      }
    } catch (e: any) {
      console.error("DEBUG: Failed to dynamically import pdf-parse:", e);
    }
  }

  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cookieParser());
  app.use(
    session({
      secret: "learning-lab-secret",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: true,
        sameSite: "none",
        httpOnly: true,
      },
    })
  );

  // Set up multer file upload handler with a 2.0MB limit
  const upload = multer({
    limits: {
      fileSize: 2 * 1024 * 1024, // 2MB limit
    },
  });

  // REST API route to parse PDF, PPTX, and PPT files to clean plain text
  app.post("/api/parse-document", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file was uploaded." });
      }

      const file = req.file;
      const originalName = file.originalname;
      const fileExt = path.extname(originalName).toLowerCase();

      // Check supported file extensions
      if (![".pdf", ".pptx", ".ppt"].includes(fileExt)) {
        return res.status(400).json({ 
          error: "Unsupported file type. Only PDF, PPTX, and PPT files are supported." 
        });
      }

      if (fileExt === ".pdf") {
        try {
          const parsedData = await pdfParse(file.buffer);
          const text = parsedData.text;
          
          if (!text || text.trim().length === 0) {
            return res.status(422).json({ 
              error: "Document text extraction returned empty content." 
            });
          }

          return res.json({ text });
        } catch (pdfError: any) {
          console.error("PDF Parsing Error for file:", originalName, pdfError);
          return res.status(500).json({ 
            error: `Failed to extract text from PDF. ${pdfError?.message || ""}` 
          });
        }
      }

      // Create a temporary file with a unique name
      const tempDir = os.tmpdir();
      const tempFilePath = path.join(tempDir, `parse_${Date.now()}_${originalName}`);

      // Write the buffer to the temp file
      await fs.promises.writeFile(tempFilePath, file.buffer);

      try {
        // Use OfficeParser to parse the file
        const ast = await OfficeParser.parseOffice(tempFilePath);
        const textResult = await ast.to("text");
        const text = textResult.value;
        
        // Clean up the temp file
        fs.promises.unlink(tempFilePath).catch((err) => {
          console.error("Failed to delete temp file:", err);
        });

        // If returned text is empty or sparse, provide a helpful fallback / error
        if (!text || text.trim().length === 0) {
          return res.status(422).json({ 
            error: "Document text extraction returned empty content." 
          });
        }

        res.json({ text });
      } catch (parseError: any) {
        // Clean up temp file on error
        fs.promises.unlink(tempFilePath).catch((err) => {
          console.error("Failed to delete temp file on error:", err);
        });
        console.error("OfficeParser Error for file:", originalName, parseError);
        res.status(500).json({ 
          error: `Failed to extract text. ${parseError?.message || ""}` 
        });
      }
    } catch (error: any) {
      console.error("Parse API Error:", error);
      res.status(500).json({ error: "Server error during file parsing" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve static files from dist/
    // Path resolution
    const __dirname = path.dirname(new URL(import.meta.url).pathname);
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
