import { useState } from 'react';
import type { Recall } from '../types/recall';

// USWDS alert palette: colored left border + small tag. Yellow gets dark
// text (white fails contrast on #ffbe2e); red and green get white text.
const severityStyles = {
  high: { border: 'border-l-alert-border', tag: 'bg-alert text-white', label: 'HIGH RISK' },
  medium: { border: 'border-l-amber', tag: 'bg-amber text-ink', label: 'MODERATE' },
  low: { border: 'border-l-sage', tag: 'bg-sage text-white', label: 'LOW RISK' },
};

function formatDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

interface RecallTagProps {
  recall: Recall;
  isReviewed: boolean;
  onToggleReviewed: (id: string) => void;
  isDistrictRelevant: boolean;
  districtName: string;
  hasNote: boolean;
  onOpenDetail: (id: string) => void;
  oversightTopics: string[];
}

export function RecallTag({
  recall,
  isReviewed,
  onToggleReviewed,
  isDistrictRelevant,
  districtName,
  hasNote,
  onOpenDetail,
  oversightTopics,
}: RecallTagProps) {
  const style = severityStyles[recall.severity];
  const [expanded, setExpanded] = useState(false);
  // Rough proxy for "line-clamp-3 is actually hiding something" — avoids
  // rendering a Show-more button on short descriptions.
  const isClamped = recall.description.length > 220;

  return (
    <article
      className={`bg-paper border border-line border-l-4 ${style.border} p-4 ${
        isReviewed ? 'opacity-60' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <span className="flex items-center gap-1.5 flex-wrap">
          <span
            className={`font-data text-[11px] font-medium tracking-wide px-2 py-0.5 ${style.tag}`}
            title={
              recall.source === 'FDA'
                ? 'Official FDA classification (Class I/II/III)'
                : 'Severity estimated from hazard keywords — CPSC publishes no official classification'
            }
          >
            {style.label}
            {recall.source === 'CPSC' ? ' · EST.' : ''}
          </span>
          {oversightTopics.length > 0 && (
            <span
              className="font-data text-[10px] text-primary-dark border border-primary-dark px-1.5 py-0.5"
              title={`Matches Oversight interest: ${oversightTopics.join(', ')}`}
            >
              OVERSIGHT: {oversightTopics[0].toUpperCase()}
            </span>
          )}
        </span>
        <time dateTime={recall.date} className="font-data text-xs text-ink-soft whitespace-nowrap">
          {formatDate(recall.date)}
        </time>
      </div>

      <h3 className="font-display text-lg font-bold leading-snug mb-1.5">
        <button
          onClick={() => onOpenDetail(recall.id)}
          className="text-left text-ink hover:text-primary hover:underline underline-offset-2"
        >
          {recall.title}
        </button>
      </h3>

      <p className={`text-sm text-ink-soft leading-snug mb-1 ${expanded ? '' : 'line-clamp-3'}`}>
        {recall.description}
      </p>
      {isClamped && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="text-xs text-primary underline underline-offset-2 mb-2 hover:text-primary-dark"
          aria-expanded={expanded}
        >
          {expanded ? 'Show less' : 'Show more'}
        </button>
      )}

      <div className="flex items-center justify-between text-xs mt-2 pt-2 border-t border-line">
        <div className="flex items-center gap-2 min-w-0">
          {recall.url ? (
            <a
              href={recall.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-2 hover:text-primary-dark whitespace-nowrap"
            >
              {recall.source} notice ↗
            </a>
          ) : (
            <span className="font-data text-ink-soft">{recall.source}</span>
          )}
          <span className="text-line">·</span>
          <span className="font-data text-ink-soft truncate">{recall.category}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {hasNote && (
            <span
              title="Has staff note"
              aria-label="Has staff note"
              className="font-data text-[10px] text-ink-soft border border-line px-1.5 py-0.5"
            >
              NOTE
            </span>
          )}
          {isDistrictRelevant && (
            <span className="font-data font-medium text-white bg-primary-dark px-2 py-0.5">
              {districtName.toUpperCase()} RELEVANT
            </span>
          )}
          <button
            onClick={() => onToggleReviewed(recall.id)}
            aria-pressed={isReviewed}
            title={isReviewed ? 'Mark as not reviewed' : 'Mark as reviewed'}
            className={`font-data px-2 py-0.5 border transition-colors ${
              isReviewed
                ? 'bg-primary-darker text-white border-primary-darker'
                : 'bg-transparent text-ink-soft border-line hover:border-primary'
            }`}
          >
            {isReviewed ? '✓ REVIEWED' : 'MARK REVIEWED'}
          </button>
        </div>
      </div>
    </article>
  );
}
