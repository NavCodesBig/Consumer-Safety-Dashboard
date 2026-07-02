import type { Recall } from '../types/recall';

// Staff will open this in Excel. Cells starting with = + - @ are executed
// as formulas there, so recall text an attacker (or just a weird product
// name) controls could become a formula-injection vector. Prefix those
// with a quote to force text interpretation.
function csvCell(value: string): string {
  let v = value;
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  return `"${v.replace(/"/g, '""')}"`;
}

export function exportRecallsCsv(
  recalls: Recall[],
  relevantIds: ReadonlySet<string>,
  districtName: string
): void {
  const header = ['Date', 'Source', 'Category', 'Severity', 'Title', 'Description', `${districtName} Relevant`, 'Link'];
  const rows = recalls.map((r) =>
    [r.date, r.source, r.category, r.severity, r.title, r.description, relevantIds.has(r.id) ? 'yes' : 'no', r.url ?? '']
      .map(csvCell)
      .join(',')
  );
  // BOM (U+FEFF) so Excel detects UTF-8 instead of mangling non-ASCII names.
  const csv = String.fromCharCode(0xfeff) + [header.map(csvCell).join(','), ...rows].join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `recalls-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
