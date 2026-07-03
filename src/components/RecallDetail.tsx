import { useEffect, useRef, useState } from 'react';
import type { Recall } from '../types/recall';

const severityLabels = { high: 'HIGH RISK', medium: 'MODERATE', low: 'LOW RISK' };
const severityTag = {
  high: 'bg-alert text-white',
  medium: 'bg-amber text-ink',
  low: 'bg-sage text-white',
};

interface RecallDetailProps {
  recall: Recall;
  isRelevant: boolean;
  districtName: string;
  oversightTopics: string[];
  isReviewed: boolean;
  onToggleReviewed: (id: string) => void;
  note: string;
  onSaveNote: (id: string, text: string) => void;
  onClose: () => void;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-ink-soft uppercase tracking-wide">{label}</dt>
      <dd className="text-sm text-ink mt-0.5">{children}</dd>
    </div>
  );
}

export function RecallDetail({
  recall,
  isRelevant,
  districtName,
  oversightTopics,
  isReviewed,
  onToggleReviewed,
  note,
  onSaveNote,
  onClose,
}: RecallDetailProps) {
  const [noteDraft, setNoteDraft] = useState(note);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    dialogRef.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/50 flex items-start justify-center overflow-y-auto p-4 sm:p-8"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Recall details: ${recall.title}`}
        tabIndex={-1}
        className="bg-paper border border-line border-t-4 border-t-primary max-w-2xl w-full p-5 outline-none"
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <span className={`font-data text-[11px] font-medium tracking-wide px-2 py-0.5 ${severityTag[recall.severity]}`}>
            {severityLabels[recall.severity]}
            {recall.source === 'CPSC' ? ' · EST.' : ''}
          </span>
          <button
            onClick={onClose}
            aria-label="Close details"
            className="text-sm text-primary underline underline-offset-2 hover:text-primary-dark"
          >
            Close ✕
          </button>
        </div>

        <h2 className="font-display text-2xl font-bold text-ink leading-tight mb-2">
          {recall.title}
        </h2>

        <p className="text-sm text-ink leading-relaxed mb-4">{recall.description}</p>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 mb-4">
          <Field label="Date">{recall.date}</Field>
          <Field label="Source / category">
            {recall.source} · {recall.category}
          </Field>
          {recall.firm && <Field label="Recalling firm">{recall.firm}</Field>}
          {recall.states.length > 0 && (
            <Field label="Firm state">{recall.states.join(', ')}</Field>
          )}
          {recall.zip && <Field label="Firm zip">{recall.zip}</Field>}
          {recall.distribution && <Field label="Distribution">{recall.distribution}</Field>}
          {recall.remedy && <Field label="Remedy">{recall.remedy}</Field>}
          {recall.contact && <Field label="Consumer contact">{recall.contact}</Field>}
          <Field label="Severity source">
            {recall.source === 'FDA'
              ? 'Official FDA classification (Class I/II/III)'
              : 'Estimated from hazard keywords — CPSC publishes no official classification'}
          </Field>
          {oversightTopics.length > 0 && (
            <Field label="Oversight interest">
              {oversightTopics.join(', ')} — potential press statement / letter candidate
            </Field>
          )}
          <Field label="District relevance">
            {isRelevant ? (
              <span className="font-data text-xs text-white bg-primary-dark px-2 py-0.5">
                {districtName.toUpperCase()} RELEVANT
              </span>
            ) : (
              <span className="text-ink-soft">Not flagged for {districtName}</span>
            )}
          </Field>
          {recall.url && (
            <Field label="Official notice">
              <a
                href={recall.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline underline-offset-2 hover:text-primary-dark"
              >
                {recall.source} recall page ↗
              </a>
            </Field>
          )}
        </dl>

        <div className="border-t border-line pt-3">
          <label htmlFor="staff-note" className="block text-sm font-semibold text-ink mb-1">
            Staff notes
          </label>
          <textarea
            id="staff-note"
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            onBlur={() => onSaveNote(recall.id, noteDraft)}
            rows={3}
            placeholder="Casework context, constituent calls, follow-ups… (saved in this browser)"
            className="text-sm px-3 py-2 border border-ink-soft bg-paper text-ink placeholder:text-ink-soft/60 w-full"
          />
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-ink-soft">Notes save automatically when you click away.</p>
            <button
              onClick={() => onToggleReviewed(recall.id)}
              aria-pressed={isReviewed}
              className={`font-data text-xs px-2 py-1 border transition-colors ${
                isReviewed
                  ? 'bg-primary-darker text-white border-primary-darker'
                  : 'bg-transparent text-ink-soft border-line hover:border-primary'
              }`}
            >
              {isReviewed ? '✓ REVIEWED' : 'MARK REVIEWED'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
