export interface SkillGap {
  present_skills: string[];
  missing_skills: string[];
  recommendations: string[];
}

export interface RoleMatch {
  role: string;
  match_percent: number;
  reasons: string[];
}

export interface SkillItem {
  name: string;
  category: 'Technical' | 'Tools & Frameworks' | 'Soft Skills' | 'Domain Knowledge';
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
}

export interface GapItem {
  skill: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  why_needed: string;
  action: string;
  time_estimate: string;
}

export interface SkillAnalysis {
  categorized_skills: SkillItem[];
  gap_items: GapItem[];
  readiness_score: number;
  assessment: string;
}

export interface CareerResult {
  filename: string;
  predicted_role: string;
  skill_summary: string;
  message: string;
  skill_gaps:     SkillGap | null;
  role_matches:   RoleMatch[] | null;
  skill_analysis: SkillAnalysis | null;
}

export interface InterviewQuestion {
  id: number;
  question: string;
  category: 'technical' | 'behavioral' | 'situational';
  difficulty: 'easy' | 'medium' | 'hard';
  hint: string;
}

export interface InterviewFeedback {
  score: number;
  grade: string;
  strengths: string[];
  improvements: string[];
  sample_answer: string;
  overall: string;
}

const CAREER_KEY = 'vision_career_state_v1';

export function loadCareer(): CareerResult | null {
  try {
    const s = localStorage.getItem(CAREER_KEY);
    return s ? JSON.parse(s) : null;
  } catch { return null; }
}

export function saveCareer(r: CareerResult | null) {
  if (r) localStorage.setItem(CAREER_KEY, JSON.stringify(r));
  else localStorage.removeItem(CAREER_KEY);
}
