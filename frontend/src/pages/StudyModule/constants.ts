import { Zap, Target, Clock } from 'lucide-react';
import { createElement } from 'react';
import { DolphinIcon, CheetahIcon, WolfIcon, PeacockIcon, RoosterIcon, OwlIcon } from '../../AnimalIcons';

export type StudyStyleId = 'dolphin' | 'cheetah' | 'wolf' | 'peacock' | 'rooster' | 'owl' | null;

export const ALL_STYLES = [
  { id: 'dolphin' as StudyStyleId, label: 'GENERAL',    sublabel: 'For everyone!',                        color: '#38bdf8', glow: 'rgba(56,189,248,0.45)',   border: 'rgba(56,189,248,0.3)',   bg: 'rgba(56,189,248,0.06)',   Icon: DolphinIcon },
  { id: 'cheetah' as StudyStyleId, label: 'SPRINT',     sublabel: 'For fast-paced learners!',             color: '#6366f1', glow: 'rgba(99,102,241,0.45)',   border: 'rgba(99,102,241,0.3)',   bg: 'rgba(99,102,241,0.06)',   Icon: CheetahIcon },
  { id: 'wolf'    as StudyStyleId, label: 'FOCUS',      sublabel: 'For those who focus on what matters!', color: '#94a3b8', glow: 'rgba(148,163,184,0.4)',   border: 'rgba(148,163,184,0.25)', bg: 'rgba(148,163,184,0.05)',  Icon: WolfIcon    },
  { id: 'peacock' as StudyStyleId, label: 'DETAILS',    sublabel: 'For those who want every detail!',     color: '#ec4899', glow: 'rgba(236,72,153,0.45)',   border: 'rgba(236,72,153,0.3)',   bg: 'rgba(236,72,153,0.06)',   Icon: PeacockIcon },
  { id: 'rooster' as StudyStyleId, label: 'EARLY BIRD', sublabel: 'For morning study lovers!',            color: '#ef4444', glow: 'rgba(239,68,68,0.45)',    border: 'rgba(239,68,68,0.3)',    bg: 'rgba(239,68,68,0.06)',    Icon: RoosterIcon },
  { id: 'owl'     as StudyStyleId, label: 'NIGHT OWL',  sublabel: 'For night study lovers!',              color: '#7c3aed', glow: 'rgba(124,58,237,0.45)',   border: 'rgba(124,58,237,0.3)',   bg: 'rgba(124,58,237,0.06)',   Icon: OwlIcon     },
];

export const DURATION_PRESETS = ['3 days', '5 days', '7 days', '10 days', '2 weeks', '3 weeks', '1 month'];

export const SCHEDULE = [
  { day: 'Day 1',  label: 'Initial Review',      color: '#6366f1' },
  { day: 'Day 3',  label: 'First Recall Test',   color: '#a855f7' },
  { day: 'Day 7',  label: 'Spaced Repetition',   color: '#3b82f6' },
  { day: 'Day 14', label: 'Deep Review',         color: '#22c55e' },
  { day: 'Day 30', label: 'Long-term Retention', color: '#f59e0b' },
];

export const TIPS = [
  { icon: createElement(Zap,    { size: 13 }), text: 'Space repetition boosts retention by 80%' },
  { icon: createElement(Target, { size: 13 }), text: 'Active recall is 2× more effective than re-reading' },
  { icon: createElement(Clock,  { size: 13 }), text: '25-min Pomodoro sessions maximise focus' },
];
