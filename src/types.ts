export interface ResumeAnalysis {
  id?: string;
  atsScore: number;
  keyIssues: string[];
  improvedResume: {
    header: string;
    summary: string;
    education: string;
    skills: string;
    experience: string;
    projects: string;
  };
  skillGaps: {
    missingTechnicalSkills: string[];
    missingSoftSkills: string[];
    roadmap: { step: string; description: string }[];
  };
  recommendedRoles: { role: string; reasoning: string }[];
  suggestedCompanies: {
    dream: string[];
    midTier: string[];
    massRecruiters: string[];
  };
  projectIdeas: { title: string; description: string; techStack: string[] }[];
  generatedJD?: string;
  jdId?: string;
  resumeVectorId?: string;
  createdAt?: any;
}

export interface UserInput {
  resumeText: string;
  targetRole?: string;
  jobDescription?: string;
}
