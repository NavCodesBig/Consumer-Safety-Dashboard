import type { Recall } from '../types/recall';

const severityLabels = { high: 'HIGH RISK', medium: 'MODERATE', low: 'LOW RISK' };

/** Plain-text digest for pasting into Slack/email — top priority recalls. */
export function buildDigestText(
  recalls: Recall[],
  relevantIds: ReadonlySet<string>,
  districtName: string
): string {
  const top = recalls
    .filter((r) => relevantIds.has(r.id) || r.severity === 'high')
    .slice(0, 10);
  const lines = [
    `*Consumer Safety Digest — ${districtName} — ${new Date().toISOString().slice(0, 10)}*`,
    '',
    ...top.map((r) => {
      const flags = [
        severityLabels[r.severity],
        relevantIds.has(r.id) ? `${districtName} RELEVANT` : null,
      ]
        .filter(Boolean)
        .join(', ');
      return `• [${flags}] ${r.title} (${r.source}, ${r.date})${r.url ? ` — ${r.url}` : ''}`;
    }),
    '',
    `${recalls.length} recalls in current view. Severity/district flags are heuristics.`,
  ];
  return lines.join('\n');
}
