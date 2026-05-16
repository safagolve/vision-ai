import { useState, useEffect } from 'react';
import { BrainCircuit, Zap, Target, TrendingUp } from 'lucide-react';
import { CareerResult, loadCareer, saveCareer } from './types';
import CareerEngineCard from './CareerEngineCard';
import RoleTargetingCard from './RoleTargetingCard';
import SkillExtractionCard from './SkillExtractionCard';
import MockInterviewCard from './MockInterviewCard';
import ModelMetricsCard from './ModelMetricsCard';

const tips = [
  { icon: <Zap size={13} />,        text: 'AI matches your skills to 500+ role profiles' },
  { icon: <Target size={13} />,     text: 'Precision skill-gap analysis in seconds' },
  { icon: <TrendingUp size={13} />, text: 'Backed by real industry hiring data' },
];

export default function CareerAdvisor() {
  const [result, setResult] = useState<CareerResult | null>(loadCareer);
  const [visible, setVisible] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // Staggered entrance trigger
    const t = setTimeout(() => setIsLoaded(true), 100);
    
    if (!result) {
      fetch('http://localhost:8000/api/career/session')
        .then(r => r.ok ? r.json() : null)
        .then(d => { if (d) { setResult(d); saveCareer(d); } })
        .catch(() => {});
    }
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="study-page">
      <div className="study-header">
        <div className="study-header-left">
          <h1 className="career-engine-hero-title">Career Engine</h1>
          <p className="study-header-sub">
            Upload your resume — AI analyses your skills, predicts your best-fit role, and preps you for the interview.
          </p>
        </div>
        <div className="study-stats-row">
          {tips.map((t, i) => (
            <div key={i} className="study-stat-chip">
              <span className="stat-chip-icon">{t.icon}</span><span>{t.text}</span>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes dropIn {
          from { opacity: 0; transform: translateY(60px); filter: blur(10px); }
          to   { opacity: 1; transform: translateY(0); filter: blur(0); }
        }
        .career-card-huge {
          opacity: 0;
        }
        .career-card-huge.animate {
          animation: dropIn 1.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      <div className="career-large-cards-container">
        {[
          { card: <CareerEngineCard result={result} onResult={setResult} onDelete={() => setResult(null)} />, color: 'career-card-orange' },
          { card: <RoleTargetingCard result={result} />, color: 'career-card-purple' },
          { card: <SkillExtractionCard result={result} />, color: 'career-card-blue' },
          { card: <MockInterviewCard result={result} />, color: 'career-card-green' },
          { card: <ModelMetricsCard />, color: 'career-card-purple' }
        ].map((item, i) => (
          <div key={i} className={`career-card-huge ${item.color} ${isLoaded ? 'animate' : ''}`} style={{ animationDelay: `${i * 0.7}s` }}>
            {item.card}
          </div>
        ))}
      </div>
    </div>
  );
}
