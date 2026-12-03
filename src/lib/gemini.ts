import { ResumeAnalysis } from "../types";
import { db, auth } from "./firebase";
import { collection, addDoc, serverTimestamp, query, where, getDocs, limit, orderBy, doc, getDoc, deleteDoc } from "firebase/firestore";

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Helper: Cosine Similarity
function cosineSimilarity(vecA: number[], vecB: number[]) {
  if (!vecA || !vecB) return 0;
  const dotProduct = vecA.reduce((sum, a, i) => sum + a * (vecB[i] || 0), 0);
  const magA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
  const magB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
  if (magA === 0 || magB === 0) return 0;
  return dotProduct / (magA * magB);
}

export async function analyzeResume(resumeText: string, targetRole: string = "Software Engineer", jobDescription: string = "", userId?: string): Promise<ResumeAnalysis> {
  if (!resumeText || resumeText.trim().length < 50) {
    throw new Error("Invalid resume content: Text is either empty or too short.");
  }

  try {
    const token = auth.currentUser ? await auth.currentUser.getIdToken() : "";
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    // 1. Validation Step
    const valRes = await fetch("/api/validate", {
      method: "POST",
      headers,
      body: JSON.stringify({ text: resumeText })
    });
    if (!valRes.ok) {
      const valErr = await valRes.json().catch(() => ({}));
      throw new Error(valErr.error || "Failed to validate document");
    }
    const valData = await valRes.json();
    const valText = valData.text || "";
    if (valText.trim().toUpperCase().startsWith("NO")) {
      throw new Error(`Invalid Document: ${valText}`);
    }

    // 2. Rate Limit Check: 5 analyses per 2 hours
    if (userId) {
      try {
        const rateLimitQ = query(
          collection(db, "analyses"),
          where("userId", "==", userId)
        );
        const limitSnap = await getDocs(rateLimitQ);
        const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;
        
        const recentAnalyses = limitSnap.docs.filter(doc => {
          const data = doc.data();
          const ms = data.createdAt?.toMillis?.() || (data.createdAt?.seconds ? data.createdAt.seconds * 1000 : 0);
          return ms >= twoHoursAgo;
        });

        if (recentAnalyses.length >= 5) {
          throw new Error("RATE_LIMIT: You have reached the maximum allowed limit of 5 resume analyses per 2-hour window.");
        }
      } catch (err: any) {
        if (err.message && err.message.includes("RATE_LIMIT:")) {
          throw err;
        }
        console.warn("Rate limit check warning:", err);
      }
    }

    // Always convert the new resume into vector data using embedding api
    const embedRes = await fetch("/api/embed", {
      method: "POST",
      headers,
      body: JSON.stringify({ contents: [resumeText] })
    });
    if (!embedRes.ok) {
      const embedErr = await embedRes.json().catch(() => ({}));
      throw new Error(embedErr.error || "Failed to generate embedding from server");
    }
    const embedData = await embedRes.json();
    const resumeEmbedding = embedData.embeddings[0];

    // Fetch last 3 resume vectors submitted by the current user (using client-side sort to avoid index requirement)
    let last3Vectors: any[] = [];
    if (userId) {
      try {
        const vectorsQ = query(
          collection(db, "resumeVectors"),
          where("userId", "==", userId)
        );
        const vectorsSnap = await getDocs(vectorsQ);
        const allVectors = vectorsSnap.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        allVectors.sort((a: any, b: any) => {
          const tA = a.createdAt?.toMillis?.() || (a.createdAt?.seconds ? a.createdAt.seconds * 1000 : 0);
          const tB = b.createdAt?.toMillis?.() || (b.createdAt?.seconds ? b.createdAt.seconds * 1000 : 0);
          return tB - tA;
        });
        
        last3Vectors = allVectors.slice(0, 3);
      } catch (err) {
        console.warn("Could not retrieve previous vectors", err);
      }
    }

    // Compare similarity with the recent 3 resumes
    let matchedVectorForExactMatch: any = null;
    let maxSimilarity = -1;
    let bestMatchedVector: any = null;

    for (const vectorDoc of last3Vectors) {
      const similarity = cosineSimilarity(resumeEmbedding, vectorDoc.embedding);
      if (similarity > maxSimilarity) {
        maxSimilarity = similarity;
        bestMatchedVector = vectorDoc;
      }
      if (similarity >= 0.999) {
        matchedVectorForExactMatch = vectorDoc;
        break; // Stop similarity searching
      }
    }

    // Requirement 2: Exact match similarity returns 1 (analogous to >= 0.999)
    if (matchedVectorForExactMatch && userId) {
      let oldJDText = "";
      let oldTargetRole = "";
      if (matchedVectorForExactMatch.jdId) {
        try {
          const jdDoc = await getDoc(doc(db, "jds", matchedVectorForExactMatch.jdId));
          if (jdDoc.exists()) {
            const data = jdDoc.data();
            oldJDText = data.text || "";
            oldTargetRole = data.targetRole || "";
          }
        } catch (e) {
          console.warn("Could not fetch old JD:", e);
        }
      }

      // Check if old JD and new JD are similar
      let isJDSimilar = false;
      if (!jobDescription && !oldJDText) {
        isJDSimilar = true;
      } else if (jobDescription && oldJDText) {
        if (jobDescription.trim().toLowerCase() === oldJDText.trim().toLowerCase()) {
          isJDSimilar = true;
        } else {
          try {
            const embedRes = await fetch("/api/embed", {
              method: "POST",
              headers,
              body: JSON.stringify({ contents: [jobDescription, oldJDText] })
            });
            if (embedRes.ok) {
              const embedData = await embedRes.json();
              const jdSimilarity = cosineSimilarity(embedData.embeddings[0], embedData.embeddings[1]);
              if (jdSimilarity >= 0.95) {
                isJDSimilar = true;
              }
            } else {
              throw new Error("Embedding API failure");
            }
          } catch (e) {
            console.warn("JD embedding match failed, fallback to string compare:", e);
            if (jobDescription.trim().toLowerCase() === oldJDText.trim().toLowerCase()) {
              isJDSimilar = true;
            }
          }
        }
      }

      const isTargetRoleSame = targetRole.trim().toLowerCase() === oldTargetRole.trim().toLowerCase();

      if (isJDSimilar && isTargetRoleSame) {
        // Share same result stored earlier and do not store any new data in history
        const analysesQ = query(
          collection(db, "analyses"),
          where("userId", "==", userId),
          where("resumeVectorId", "==", matchedVectorForExactMatch.id)
        );
        const analysesSnap = await getDocs(analysesQ);
        if (!analysesSnap.empty) {
          const allAnalyses = analysesSnap.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          allAnalyses.sort((a: any, b: any) => {
            const tA = a.createdAt?.toMillis?.() || (a.createdAt?.seconds ? a.createdAt.seconds * 1000 : 0);
            const tB = b.createdAt?.toMillis?.() || (b.createdAt?.seconds ? b.createdAt.seconds * 1000 : 0);
            return tB - tA;
          });
          const parsedData = allAnalyses[0] as ResumeAnalysis;
          return {
            id: allAnalyses[0].id,
            ...parsedData
          };
        }
      }
    }

    // Requirement 3: If user didn't upload a JD
    let finalJD = jobDescription;
    let isCase1 = false;

    if (!jobDescription && userId) {
      if (maxSimilarity >= 0.98 && bestMatchedVector) {
        // Case 1: Best match similarity >= 0.98
        let oldJDText = "";
        let oldTargetRole = "";
        if (bestMatchedVector.jdId) {
          try {
            const jdDoc = await getDoc(doc(db, "jds", bestMatchedVector.jdId));
            if (jdDoc.exists()) {
              const data = jdDoc.data();
              oldJDText = data.text || "";
              oldTargetRole = data.targetRole || "";
            }
          } catch (e) {
            console.warn("Could not fetch matched JD:", e);
          }
        }

        const isTargetRoleSame = targetRole.trim().toLowerCase() === oldTargetRole.trim().toLowerCase();

        if (oldJDText && isTargetRoleSame) {
          finalJD = oldJDText;
          isCase1 = true;

          // Retrieve previous analysis of that matching resume as it is the same result
          const analysesQ = query(
            collection(db, "analyses"),
            where("userId", "==", userId),
            where("resumeVectorId", "==", bestMatchedVector.id)
          );
          const analysesSnap = await getDocs(analysesQ);
          if (!analysesSnap.empty) {
            const allAnalyses = analysesSnap.docs.map(doc => ({
              id: doc.id,
              ...doc.data()
            }));
            allAnalyses.sort((a: any, b: any) => {
              const tA = a.createdAt?.toMillis?.() || (a.createdAt?.seconds ? a.createdAt.seconds * 1000 : 0);
              const tB = b.createdAt?.toMillis?.() || (b.createdAt?.seconds ? b.createdAt.seconds * 1000 : 0);
              return tB - tA;
            });
            const parsedData = allAnalyses[0] as ResumeAnalysis;
            return {
              id: allAnalyses[0].id,
              ...parsedData
            };
          }
        }
      }
    }

    // Core NLP Analysis via secure server-side API
    const analyzeRes = await fetch("/api/analyze", {
      method: "POST",
      headers,
      body: JSON.stringify({ resumeText, targetRole, jobDescription: finalJD })
    });
    if (!analyzeRes.ok) {
      const errData = await analyzeRes.json().catch(() => ({}));
      throw new Error(errData.error || "Failed to analyze resume from server");
    }
    const analyzeData = await analyzeRes.json();
    const analysis = JSON.parse(analyzeData.text);

    // Guarantee atsScore is stored as a number type
    if (analysis.atsScore !== undefined) {
      analysis.atsScore = Number(analysis.atsScore) || 0;
    }

    // If Case 1 happened, do not store in history as the previous data is already same!
    if (isCase1) {
      return analysis;
    }

    // Save to Database (Requirement 1, Case 2 & Case 3)
    if (userId) {
      let jdId = "";

      // Save JD text
      if (jobDescription) {
        try {
          const jdDocRef = await addDoc(collection(db, "jds"), {
            userId,
            text: jobDescription,
            targetRole,
            createdAt: serverTimestamp()
          });
          jdId = jdDocRef.id;
        } catch (e) {
          handleFirestoreError(e, OperationType.CREATE, "jds");
        }
      } else if (analysis.generatedJD) {
        try {
          const jdDocRef = await addDoc(collection(db, "jds"), {
            userId,
            text: analysis.generatedJD,
            targetRole,
            createdAt: serverTimestamp()
          });
          jdId = jdDocRef.id;
        } catch (e) {
          handleFirestoreError(e, OperationType.CREATE, "jds");
        }
      }

      let vectorId = "";
      if (jdId) {
        try {
          const vecDocRef = await addDoc(collection(db, "resumeVectors"), {
            userId,
            jdId,
            embedding: resumeEmbedding,
            createdAt: serverTimestamp()
          });
          vectorId = vecDocRef.id;
        } catch (e) {
          handleFirestoreError(e, OperationType.CREATE, "resumeVectors");
        }
      }

      const finalJDText = jobDescription || analysis.generatedJD || "";

      let savedAnalysisRef;
      try {
        savedAnalysisRef = await addDoc(collection(db, "analyses"), {
          ...analysis,
          userId,
          resumeText,
          targetRole,
          jobDescription: finalJDText,
          jdId: jdId || null,
          resumeVectorId: vectorId || null,
          createdAt: serverTimestamp(),
          isHistory: true
        });
      } catch (e) {
        handleFirestoreError(e, OperationType.CREATE, "analyses");
      }

      analysis.id = savedAnalysisRef.id;

      // Auto-cleanup: Enforce maximum history size of 15 reports
      try {
        const listQ = query(collection(db, "analyses"), where("userId", "==", userId));
        const listSnap = await getDocs(listQ);
        const userAnalyses = listSnap.docs.map(doc => ({
          id: doc.id,
          createdAtMs: doc.data().createdAt?.toMillis?.() || (doc.data().createdAt?.seconds ? doc.data().createdAt.seconds * 1000 : Date.now())
        }));

        // Sort ascending (oldest first)
        userAnalyses.sort((a, b) => a.createdAtMs - b.createdAtMs);

        // If newly added report pushes total beyond 15, delete the oldest
        if (userAnalyses.length > 15) {
          const excessCount = userAnalyses.length - 15;
          for (let i = 0; i < excessCount; i++) {
            const oldestItem = userAnalyses[i];
            try {
              await deleteAnalysis(oldestItem.id);
            } catch (delErr) {
              console.warn("Failed to delete stale history record during auto-cap:", oldestItem.id, delErr);
            }
          }
        }
      } catch (listErr) {
        console.warn("Auto-cleanup listing warning:", listErr);
      }
    }

    return analysis;
  } catch (error: any) {
    console.error("Analysis Error:", error);
    throw new Error(error.message || "Deep analysis failed due to a processing error.");
  }
}

export async function fetchHistory(userId: string) {
  try {
    const q = query(
      collection(db, "analyses"),
      where("userId", "==", userId)
    );
    
    const snap = await getDocs(q);
    const results = snap.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as any[];

    results.sort((a, b) => {
      const tA = a.createdAt?.toMillis?.() || (a.createdAt?.seconds ? a.createdAt.seconds * 1000 : 0);
      const tB = b.createdAt?.toMillis?.() || (b.createdAt?.seconds ? b.createdAt.seconds * 1000 : 0);
      return tB - tA;
    });

    return results.slice(0, 20);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "analyses");
  }
}

export async function deleteAnalysis(id: string) {
  try {
    const docRef = doc(db, "analyses", id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      if (data.jdId) {
        try { await deleteDoc(doc(db, "jds", data.jdId)); } catch (e) {}
      }
      if (data.resumeVectorId) {
        try { await deleteDoc(doc(db, "resumeVectors", data.resumeVectorId)); } catch (e) {}
      }
    }
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `analyses/${id}`);
  }
}

export async function clearAllHistory(userId: string) {
  try {
    const analysesQ = query(collection(db, "analyses"), where("userId", "==", userId));
    const analysesSnap = await getDocs(analysesQ);
    for (const item of analysesSnap.docs) {
      const data = item.data();
      if (data.jdId) {
        try { await deleteDoc(doc(db, "jds", data.jdId)); } catch (e) {}
      }
      if (data.resumeVectorId) {
        try { await deleteDoc(doc(db, "resumeVectors", data.resumeVectorId)); } catch (e) {}
      }
      await deleteDoc(item.ref);
    }

    // Clean remaining JDs just in case
    const jdsQ = query(collection(db, "jds"), where("userId", "==", userId));
    const jdsSnap = await getDocs(jdsQ);
    for (const item of jdsSnap.docs) {
      await deleteDoc(item.ref);
    }

    // Clean remaining vectors just in case
    const vectorsQ = query(collection(db, "resumeVectors"), where("userId", "==", userId));
    const vectorsSnap = await getDocs(vectorsQ);
    for (const item of vectorsSnap.docs) {
      await deleteDoc(item.ref);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, "analyses");
  }
}
