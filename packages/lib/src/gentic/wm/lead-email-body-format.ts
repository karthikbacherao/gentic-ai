/** Normalize LLM draft body for outbound lead email (plain + HTML). */

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Cleans draft text: strip placeholder name, trailing spaces per line, excess blank lines,
 * and standardize sign-off as **Askable Sales Team**.
 */
export function normalizeLeadEmailPlainBody(body: string): string {
  let t = body.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();

  t = t.replace(/\[Your Name\]/gi, '');
  t = t.replace(/\[your name\]/gi, '');
  t = t.replace(/\n+Askable Team\s*$/i, '\n\nAskable Sales Team');
  t = t.replace(/Askable Sales Team\s*\n+\s*Askable Team/gi, 'Askable Sales Team');

  t = t
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n');
  t = t.replace(/\n{3,}/g, '\n\n').trim();

  if (!/Askable Sales Team\s*$/i.test(t)) {
    if (/(Best regards|Kind regards|Sincerely|Thanks),?\s*$/i.test(t)) {
      t = `${t}\n\nAskable Sales Team`;
    } else {
      t = `${t}\n\nBest regards,\n\nAskable Sales Team`;
    }
  }

  return t.trim();
}

/** Paragraph-based HTML so clients do not double-space `\n\n` as extra blank lines. */
export function leadEmailBodyToHtml(body: string): string {
  const normalized = normalizeLeadEmailPlainBody(body);
  const paragraphs = normalized
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  if (paragraphs.length === 0) {
    return '<p style="margin:0;line-height:1.6;"></p>';
  }

  return paragraphs
    .map((p) => {
      const inner = escapeHtml(p).replace(/\n/g, '<br>');
      return `<p style="margin:0 0 1em;line-height:1.6;font-family:inherit;">${inner}</p>`;
    })
    .join('');
}
