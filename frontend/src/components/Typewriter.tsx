import { useState, useEffect } from 'react';

interface Props {
  words: string[];
  typingSpeed?: number;
  deletingSpeed?: number;
  pauseMs?: number;
  className?: string;
}

export default function Typewriter({
  words,
  typingSpeed = 75,
  deletingSpeed = 45,
  pauseMs = 2400,
  className,
}: Props) {
  const [text, setText] = useState('');
  const [wordIdx, setWordIdx] = useState(0);
  const [phase, setPhase] = useState<'typing' | 'deleting' | 'pausing'>('typing');

  useEffect(() => {
    const word = words[wordIdx % words.length];

    if (phase === 'typing') {
      if (text.length < word.length) {
        const t = setTimeout(() => setText(word.slice(0, text.length + 1)), typingSpeed);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => setPhase('deleting'), pauseMs);
      return () => clearTimeout(t);
    }

    if (phase === 'deleting') {
      if (text.length > 0) {
        const t = setTimeout(() => setText(text.slice(0, -1)), deletingSpeed);
        return () => clearTimeout(t);
      }
      setWordIdx(i => (i + 1) % words.length);
      setPhase('typing');
    }
  }, [text, phase, wordIdx, words, typingSpeed, deletingSpeed, pauseMs]);

  return (
    <span className={className}>
      {text}
      <span className="typewriter-cursor" aria-hidden />
    </span>
  );
}
