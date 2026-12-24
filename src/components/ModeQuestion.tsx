import type { Mode } from '@/lib/calendar';

import { t } from '@/lib/i18n';
import '@fontsource/caveat/600.css';

import './mode-question.css';

type QuestionProps = {
  mode: Mode;
  onChange: (mode: Mode) => void;
};

const MarginNote = ({ prompt }: { prompt: string }) => (
  <span className="margin-note">
    <span className="note-text">{prompt}</span>
    <svg
      aria-hidden="true"
      viewBox="0 0 36 48"
    >
      <path d="M2 4 C34 -1 45 28 10 43 M15 32 Q13 38 10 43 Q16 43 22 45" />
    </svg>
  </span>
);

export const ModeQuestion = ({ mode, onChange }: QuestionProps) => {
  const current = t[mode];
  const other = mode === 'exams' ? 'midterms' : 'exams';
  return (
    <h2
      aria-label={current.question}
      className="mode-question row-start-2 text-balance text-2xl font-semibold tracking-tight sm:text-3xl"
    >
      {current.before}
      <span className="inline-block">
        <button
          className="question-word rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          onClick={() => {
            onChange(other);
          }}
          type="button"
        >
          <span className="active-word">{current.word}</span>
          <MarginNote prompt={t[other].ask} />
          <svg
            aria-hidden="true"
            className="pencil-line"
            preserveAspectRatio="none"
            viewBox="0 0 160 10"
          >
            <path d="M2 7 Q73 -1 158 5 Q82 3 37 8" />
          </svg>
        </button>
        {current.after}
      </span>
    </h2>
  );
};
