import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import admin from "firebase-admin";
import dotenv from "dotenv";
import fs from "fs";
import { GoogleGenAI, Type } from "@google/genai";
import rateLimit from "express-rate-limit";

dotenv.config({ override: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin (Only if config exists)
if (!admin.apps.length) {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(configPath)) {
    const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
    if (config.projectId && config.projectId !== "remixed-project-id") {
      admin.initializeApp({
        projectId: config.projectId,
      });
    } else {
      admin.initializeApp();
    }
  } else {
    admin.initializeApp();
  }
}

// Initialize Gemini client on the server
const apiKey = (process.env.GEMINI_API_KEY || "").trim().replace(/^["']|["']$/g, '');
console.log("Server Init: GEMINI_API_KEY length is", apiKey.length);

const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.set("trust proxy", 1);
  app.use(cors());
  app.use(express.json({ limit: "8mb" }));

  // Middleware for Firebase Auth
  const authenticateUser = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.method === "OPTIONS") return next();
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized: Missing or invalid token" });
    }
    const token = authHeader.split(" ")[1];
    try {
      const decodedToken = await admin.auth().verifyIdToken(token);
      (req as any).user = decodedToken;
      next();
    } catch (err) {
      console.error("Auth error:", err);
      return res.status(401).json({ error: "Unauthorized: Invalid token" });
    }
  };

  const analyzeLimiter = rateLimit({
    windowMs: 2 * 60 * 60 * 1000, // 2 hours
    max: 5, // Limit each user strictly to 5 requests per windowMs
    keyGenerator: (req) => {
      return (req as any).user?.uid || "anonymous";
    },
    message: { error: "RATE_LIMIT: You have reached the maximum allowed limit of 5 resume analyses per 2-hour window." }
  });

  // API Route: Embed content
  app.post("/api/embed", authenticateUser, async (req, res) => {
    try {
      if (!apiKey) {
        return res.status(400).json({ error: "API integration error: GEMINI_API_KEY is not configured on the server." });
      }
      const { contents } = req.body;
      if (!contents || !Array.isArray(contents)) {
        res.status(400).json({ error: "Invalid payload: contents must be an array of strings." });
        return;
      }
      const embedResult = await ai.models.embedContent({
        model: "gemini-embedding-2-preview",
        contents: contents
      });
      res.json({ embeddings: embedResult.embeddings.map(e => e.values) });
    } catch (err: any) {
      console.error("Embedding API error:", err);
      const status = typeof err?.status === "number" && err.status >= 400 && err.status < 600 ? err.status : 500;
      res.status(status).json({ error: err.message || "Failed to generate embedding" });
    }
  });

  // API Route: Validate resume
  app.post("/api/validate", authenticateUser, async (req, res) => {
    try {
      if (!apiKey) {
        return res.status(400).json({ error: "API integration error: GEMINI_API_KEY is not configured on the server." });
      }
      const { text } = req.body;
      if (!text) {
        res.status(400).json({ error: "Missing text to validate" });
        return;
      }
      const validationPrompt = `Determine if the following text is a professional resume or CV. Return only "YES" or "NO" followed by a reason if NO.\n\nText: ${text.substring(0, 1000)}`;
      const valResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: validationPrompt
      });
      res.json({ text: valResponse.text });
    } catch (err: any) {
      console.error("Validate API error:", err);
      const status = typeof err?.status === "number" && err.status >= 400 && err.status < 600 ? err.status : 500;
      res.status(status).json({ error: err.message || "Failed to validate document" });
    }
  });

  // API Route: Validate and Analyze resume
  app.post("/api/analyze", authenticateUser, analyzeLimiter, async (req, res) => {
    try {
      if (!apiKey) {
        return res.status(400).json({ error: "API integration error: GEMINI_API_KEY is not configured on the server." });
      }
      const { resumeText, targetRole, jobDescription } = req.body;
      if (!resumeText) {
        res.status(400).json({ error: "Missing resumeText" });
        return;
      }

      // 1. Validation Step
      const validationPrompt = `Determine if the following text is a professional resume or CV. Return only "YES" or "NO" followed by a reason if NO.\n\nText: ${resumeText.substring(0, 1000)}`;
      const valResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: validationPrompt
      });

      const valText = valResponse.text || "";
      if (valText.trim().toUpperCase().startsWith("NO")) {
        res.status(400).json({ error: `Invalid Document: ${valText}` });
        return;
      }

      // 2. Core NLP Analysis
      const finalJD = jobDescription;
      const prompt = `
        You are an elite ATS (Applicant Tracking System) Algorithm and Senior Recruiter.
        
        TASK: Analyze the resume for the role: "${targetRole}".
        ${finalJD ? `CONTEXT (Job Description): """ ${finalJD} """` : "CONTEXT: No job description provided. Generate one suited for this resume."}

        RESUME:
        """
        ${resumeText}
        """

        SCORING CRITERIA (0-100):
        - 5 pts: Contact Information (Missing email/phone/LinkedIn reduces this).
        - 10 pts: Summary/Objective (Strength and relevance).
        - 25 pts: Keywords Matching (Skill alignment with "${targetRole}").
        - 40 pts: Experience Impact (Quantified results, STAR method).
        - 10 pts: Education & Certs (Relevance).
        - 10 pts: Layout & ATS Friendliness.

        DETERMINISTIC INSTRUCTIONS:
        - SCORE CONSISTENCY: Identical input MUST yield the identical score.
        - ACCURACY: Be strict. Do not inflate scores. Most candidates should fall between 50-75. Only "Unicorn" candidates (High-tier college + relevant experience + quantified impact) get 85+.
        - TOLERANCE: Changes in role should shift the score by roughly +/- 5 to 10 points based on keyword delta.
        - Focus on the Indian Job Market (2024-2026 trends for MNCs and Startups).
        - If the resume is not a match for technical roles, suggest "Pivotal Transitions" to operations, management, or customer-centric roles.
        - if NO JD WAS PROVIDED: Generate a professional, highly relevant Job Description of about 150-250 words that is perfectly suited for the given resume's target role of "${targetRole}", evaluate the resume against this generated Job Description, and output this exact generated Job Description in the 'generatedJD' field of the JSON. If a JD was already provided, output an empty string in 'generatedJD'.
      `;

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          temperature: 0, // CRITICAL FOR CONSISTENCY
          seed: 42,      // EXTRA CONSISTENCY
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: ["atsScore", "keyIssues", "improvedResume", "skillGaps", "recommendedRoles", "suggestedCompanies", "projectIdeas"],
            properties: {
              atsScore: { type: Type.NUMBER },
              keyIssues: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvedResume: {
                type: Type.OBJECT,
                required: ["header", "summary", "education", "skills", "experience", "projects"],
                properties: {
                  header: { type: Type.STRING },
                  summary: { type: Type.STRING },
                  education: { type: Type.STRING },
                  skills: { type: Type.STRING },
                  experience: { type: Type.STRING },
                  projects: { type: Type.STRING }
                }
              },
              skillGaps: {
                type: Type.OBJECT,
                required: ["missingTechnicalSkills", "missingSoftSkills", "roadmap"],
                properties: {
                  missingTechnicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                  missingSoftSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                  roadmap: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ["step", "description"],
                      properties: {
                        step: { type: Type.STRING },
                        description: { type: Type.STRING }
                      }
                    }
                  }
                }
              },
              recommendedRoles: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ["role", "reasoning"],
                  properties: {
                    role: { type: Type.STRING },
                    reasoning: { type: Type.STRING }
                  }
                }
              },
              suggestedCompanies: {
                type: Type.OBJECT,
                required: ["dream", "midTier", "massRecruiters"],
                properties: {
                  dream: { type: Type.ARRAY, items: { type: Type.STRING } },
                  midTier: { type: Type.ARRAY, items: { type: Type.STRING } },
                  massRecruiters: { type: Type.ARRAY, items: { type: Type.STRING } }
                }
              },
              projectIdeas: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ["title", "description", "techStack"],
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    techStack: { type: Type.ARRAY, items: { type: Type.STRING } }
                  }
                }
              },
              generatedJD: { type: Type.STRING }
            }
          }
        }
      });

      const val = result.text;
      if (!val) {
        throw new Error("No textual response from Gemini");
      }

      res.json({ text: val });
    } catch (err: any) {
      console.error("Analyze API error:", err);
      const status = typeof err?.status === "number" && err.status >= 400 && err.status < 600 ? err.status : 500;
      res.status(status).json({ error: err.message || "Failed to analyze resume" });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Deep Career Server running at http://localhost:${PORT}`);
  });
}

startServer();
