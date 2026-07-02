import { useState } from 'react';
import type { Recall } from '../types/recall';

const severityStyles = {
  high: { bg: 'bg-alert-soft', border: 'border-alert', text: 'text-alert', label: 'HIGH RISK' },
  medium: { bg: 'bg-amber-soft', border: 'border-amber', text: 'text-amber', label: 'MODERATE' },
  low: { bg: 'bg-sage-soft', border: 'border-sage', text: 'text-sage', label: 'LOW RISK' },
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
}

export function RecallTag({ recall, isReviewed, onToggleReviewed }: RecallTagProps) {
  const style = severityStyles[recall.severity];
  const [expanded, setExpanded] = useState(false);
  // Rough proxy for "line-clamp-3 is actually hiding something" — avoids
  // rendering a Show-more button on short descriptions.
  const isClamped = recall.description.length > 220;

  return (
    <article
      className={`relative border-2 ${style.border} ${style.bg} rounded-sm p-4 pl-6 ${isReviewed ? 'opacity-55' : ''}`}
      style={{
        // clip-path carves a triangular notch out of the left edge,
        // like a physical shipping/hazard tag would have for string.
        clipPath: 'polygon(0% 50%, 12px 0%, 100% 0%, 100% 100%, 12px 100%)',
      }}
    >
      {/* the "grommet hole" of the tag */}
      <div className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-paper border border-ink-soft" />

      <div className="flex items-start justify-between gap-3 mb-2">
        <span className={`font-data text-xs font-medium tracking-wide ${style.text}`}>
          {style.label}
        </span>
        <time dateTime={recall.date} className="font-data text-xs text-ink-soft whitespace-nowrap">
          {formatDate(recall.date)}
        </time>
      </div>

      <h3 className="font-display text-xl font-semibold text-ink leading-tight mb-1">
        {recall.title}
      </h3>

      <p className={`text-sm text-ink-soft leading-snug mb-1 ${expanded ? '' : 'line-clamp-3'}`}>
        {recall.description}
      </p>
      {isClamped && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="font-data text-xs text-ink underline underline-offset-2 mb-2 hover:text-alert"
          aria-expanded={expanded}
        >
          {expanded ? 'Show less' : 'Show more'}
        </button>
      )}

      <div className="flex items-center justify-between text-xs mt-2">
        <div className="flex items-center gap-2 min-w-0">
          {recall.url ? (
            <a
              href={recall.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-data text-ink underline underline-offset-2 hover:text-alert whitespace-nowrap"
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
          {recall.isDistrictRelevant && (
            <span className="font-data font-medium text-ink bg-line/40 px-2 py-0.5 rounded-sm">
              IL-8 RELEVANT
            </span>
          )}
          <button
            onClick={() => onToggleReviewed(recall.id)}
            aria-pressed={isReviewed}
            title={isReviewed ? 'Mark as not reviewed' : 'Mark as reviewed'}
            className={`font-data px-2 py-0.5 rounded-sm border transition-colors ${
              isReviewed
                ? 'bg-ink text-paper border-ink'
                : 'bg-transparent text-ink-soft border-line hover:border-ink'
            }`}
          >
            {isReviewed ? '✓ REVIEWED' : 'MARK REVIEWED'}
          </button>
        </div>
      </div>
    </article>
  );
}
