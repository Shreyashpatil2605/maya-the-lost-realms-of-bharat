import { useState } from 'react';
import { HERO_CLASSES, type HeroClassId } from '../types/game';

interface CinematicIntroModalProps {
  heroClass: HeroClassId;
  onComplete: () => void;
}

const STORY_SLIDES = [
  {
    act: 'ACT I · THE SHATTERED VEIL',
    title: 'A Shadow Over Bharat',
    text: 'For centuries, the Veil of MĀYĀ kept harmony between four sacred realms. Now, an ancient curse has fractured the Veil—sealing gates, waking shadow imps, and trapping the Sky Guardian in wrath.',
    accent: '#fbbf24',
  },
  {
    act: 'ACT II · FOUR LOST REALMS',
    title: 'From Village Hearth to Floating Citadel',
    text: 'Your journey begins in the Forgotten Village. Unseal the North Gate to enter the Temple of Echoes, cross the shifting sands of the Desert Kingdom, and ascend to the Sky Citadel above the clouds.',
    accent: '#38bdf8',
  },
  {
    act: 'ACT III · LIVING STORIES & D20 FATE',
    title: 'Every Word & Roll Shapes the World',
    text: 'Powered by Sarvam AI, every villager, sage, and merchant remembers your deeds, earns or loses trust, and reacts to your choices. Roll d20 checks, uncover hidden caves, and forge your own ending.',
    accent: '#86efac',
  },
];

export function CinematicIntroModal({
  heroClass,
  onComplete,
}: CinematicIntroModalProps) {
  const [step, setStep] = useState(0);
  const slide = STORY_SLIDES[step];
  const cls = HERO_CLASSES[heroClass];
  const isLast = step === STORY_SLIDES.length - 1;

  return (
    <div className="dialogue-backdrop" role="dialog" aria-modal="true">
      <div
        className="intro-card"
        style={{ borderColor: slide.accent }}
      >
        <div className="intro-act" style={{ color: slide.accent }}>
          {slide.act}
        </div>
        <h2 className="intro-title">{slide.title}</h2>
        <p className="intro-text">{slide.text}</p>

        {isLast && (
          <div className="intro-hero-pill">
            Chosen Hero: <strong>{cls.name}</strong> ({cls.archetype})
          </div>
        )}

        <div className="intro-dots">
          {STORY_SLIDES.map((_, i) => (
            <span
              key={i}
              className={`intro-dot ${i === step ? 'is-active' : ''}`}
              style={i === step ? { background: slide.accent } : undefined}
            />
          ))}
        </div>

        <div className="intro-actions">
          <button type="button" className="menu-btn" onClick={onComplete}>
            Skip Intro
          </button>
          <button
            type="button"
            className="menu-btn is-primary"
            onClick={() => {
              if (isLast) onComplete();
              else setStep((s) => s + 1);
            }}
          >
            {isLast ? 'Begin Adventure ->' : 'Next ->'}
          </button>
        </div>
      </div>
    </div>
  );
}
