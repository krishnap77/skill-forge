export interface ParsedResumeData {
  candidateName?: string;
  targetRoleFit?: string;
  atsScore?: number;
  summary?: string;
  sectionScores?: {
    technicalDepth: number;
    projectComplexity: number;
    impactAndMetrics: number;
    atsReadability: number;
  };
  skills: string[];
  categorizedSkills?: {
    languages: string[];
    frameworks: string[];
    toolsAndDatabases: string[];
    coreConcepts: string[];
  };
  strengths?: string[];
  improvements?: string[];
  missingKeywords?: string[];
  experience: {
    role: string;
    company: string;
    duration: string;
    highlights: string[];
  }[];
  projects: {
    name: string;
    techStack: string[];
    description: string;
    complexity?: 'Basic' | 'Intermediate' | 'Advanced';
    interviewQuestions?: string[];
  }[];
  education?: {
    degree: string;
    institution: string;
    year: string;
    score?: string;
  }[];
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL?: string | null;
  resumeUrl?: string;
  parsedResume?: ParsedResumeData;
  createdAt?: number;
}