import { createContext, useContext, useState, ReactNode } from 'react';

export interface StudyResult {
  filename: string;
  text_preview: string;
  message: string;
  total_word_count: number;
}

interface StudyState {
  results: StudyResult[];
  planMode: 'pdf' | 'manual' | null;
  studyStyle: string | null;
  studyDuration: string | null;
  studyHours: string;
  setupDone: boolean;
  customDuration: boolean;
  customDurationVal: string;
  wordLimit: number;        // 0 = no limit (full text)
  maxWordCount: number;     // total words across all uploaded PDFs
}

interface StudyContextType extends StudyState {
  addResult: (r: StudyResult) => void;
  removeResult: (filename: string) => void;
  clearResults: () => void;
  setPlanMode: (v: 'pdf' | 'manual' | null) => void;
  setStudyStyle: (v: string | null) => void;
  setStudyDuration: (v: string | null) => void;
  setStudyHours: (v: string) => void;
  setSetupDone: (v: boolean) => void;
  setCustomDuration: (v: boolean) => void;
  setCustomDurationVal: (v: string) => void;
  setWordLimit: (v: number) => void;
  setMaxWordCount: (v: number) => void;
  resetSetup: () => void;
}

const KEY = 'vision_study_state_v2';

const defaultState: StudyState = {
  results: [],
  planMode: null,
  studyStyle: null,
  studyDuration: null,
  studyHours: '',
  setupDone: false,
  customDuration: false,
  customDurationVal: '',
  wordLimit: 0,
  maxWordCount: 0,
};

function load(): StudyState {
  try {
    const s = localStorage.getItem(KEY);
    return s ? { ...defaultState, ...JSON.parse(s) } : defaultState;
  } catch { return defaultState; }
}

const StudyContext = createContext<StudyContextType>({
  ...defaultState,
  addResult: () => {},
  removeResult: () => {},
  clearResults: () => {},
  setPlanMode: () => {},
  setStudyStyle: () => {},
  setStudyDuration: () => {},
  setStudyHours: () => {},
  setSetupDone: () => {},
  setCustomDuration: () => {},
  setCustomDurationVal: () => {},
  setWordLimit: () => {},
  setMaxWordCount: () => {},
  resetSetup: () => {},
});

export function StudyProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StudyState>(load);

  const update = (patch: Partial<StudyState>) => {
    setState(prev => {
      const next = { ...prev, ...patch };
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  };

  const addResult = (r: StudyResult) => {
    setState(prev => {
      const results = [...prev.results.filter(x => x.filename !== r.filename), r];
      const maxWordCount = results.reduce((sum, res) => sum + (res.total_word_count || 0), 0);
      const next = { ...prev, results, maxWordCount };
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  };

  const removeResult = (filename: string) => {
    setState(prev => {
      const results = prev.results.filter(r => r.filename !== filename);
      const maxWordCount = results.reduce((sum, r) => sum + (r.total_word_count || 0), 0);
      const next = { ...prev, results, maxWordCount };
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  };

  const resetSetup = () => update({
    studyStyle: null, planMode: null, studyDuration: null,
    studyHours: '', setupDone: false, customDuration: false, customDurationVal: '',
  });

  return (
    <StudyContext.Provider value={{
      ...state,
      addResult,
      removeResult,
      clearResults: () => update({ results: [], maxWordCount: 0, wordLimit: 0 }),
      setPlanMode:         (v) => update({ planMode: v }),
      setStudyStyle:       (v) => update({ studyStyle: v }),
      setStudyDuration:    (v) => update({ studyDuration: v }),
      setStudyHours:       (v) => update({ studyHours: v }),
      setSetupDone:        (v) => update({ setupDone: v }),
      setCustomDuration:   (v) => update({ customDuration: v }),
      setCustomDurationVal:(v) => update({ customDurationVal: v }),
      setWordLimit:        (v) => update({ wordLimit: v }),
      setMaxWordCount:     (v) => update({ maxWordCount: v }),
      resetSetup,
    }}>
      {children}
    </StudyContext.Provider>
  );
}

export function useStudy() { return useContext(StudyContext); }
