export interface Module {
  id: string;
  name: string;
  code: string;
  grade: string;
  status: 'active' | 'completed';
}

export interface UserProfile {
  name: string;
  email: string;
  university: string;
  year: string;
  modules: Module[];
  interests: string[];
  careerGoal: string;
}

export const DEFAULT_PROFILE: UserProfile = {
  name: '',
  email: '',
  university: '',
  year: '2nd Year',
  modules: [],
  interests: [],
  careerGoal: '',
};

function profileKey(userId?: number | null): string {
  return userId ? `vision_profile_v1_${userId}` : 'vision_profile_v1_guest';
}

export function loadProfile(userId?: number | null): UserProfile {
  try {
    const s = localStorage.getItem(profileKey(userId));
    return s ? { ...DEFAULT_PROFILE, ...JSON.parse(s) } : { ...DEFAULT_PROFILE };
  } catch { return { ...DEFAULT_PROFILE }; }
}

export function saveProfile(p: UserProfile, userId?: number | null) {
  localStorage.setItem(profileKey(userId), JSON.stringify(p));
}

export function getInitials(name: string): string {
  return name.trim().split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'U';
}

export const GRADE_OPTIONS = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F', 'In Progress'];
export const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate', 'PhD'];
export const INTEREST_SUGGESTIONS = [
  'Web Development', 'Mobile Development', 'Machine Learning', 'Data Science',
  'Algorithms', 'Cloud Computing', 'Cybersecurity', 'DevOps', 'UI/UX Design',
  'Game Development', 'Databases', 'Computer Vision', 'NLP', 'Blockchain',
  'Embedded Systems', 'Networking', 'Software Architecture', 'Open Source',
];
