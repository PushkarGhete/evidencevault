/**
 * Minimal CSV builder — no external dependency needed for straightforward
 * tabular exports. Handles quoting per RFC 4180 (wraps in quotes and
 * escapes embedded quotes whenever a value contains a comma, quote, or
 * newline).
 */
function escapeCell(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsvRow(values) {
  return values.map(escapeCell).join(',');
}

/** Builds a labeled section: a title line, a header row, then data rows. */
export function buildCsvSection(title, headers, rows) {
  const lines = [`# ${title}`, toCsvRow(headers)];
  for (const row of rows) {
    lines.push(toCsvRow(row));
  }
  return lines.join('\r\n');
}

/** Joins multiple sections with a blank line between each, for a single combined export file. */
export function joinCsvSections(sections) {
  return sections.join('\r\n\r\n');
}
