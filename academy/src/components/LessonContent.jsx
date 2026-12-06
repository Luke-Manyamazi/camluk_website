/**
 * Renders lesson notes written in the light markdown used in data/courses.js:
 *   **Heading** on its own line   → sub-heading
 *   • item                         → bullet list
 *   1. item                        → numbered list
 *   lines of HTML / CSS / JS       → code block (detected automatically)
 *   **bold** inside a line         → bold
 * The same rules are used by scripts/build-resources.py for the PDF notes.
 */

export function isCodeLine(line) {
  const t = line.trim();
  if (!t) return false;
  if (/^\s{2,}\S/.test(line)) return true;                       // indented
  if (/^<[!/a-zA-Z]/.test(t)) return true;                       // HTML
  if (/^[.#]?[a-zA-Z][\w\s.#:>,\-[\]="']*\{\s*$/.test(t)) return true; // CSS selector {
  if (/^\}\)?\s*;?$/.test(t)) return true;                       // closing brace
  if (/^[*.#]?[a-zA-Z*][\w\s.#:>,\-[\]="'()]*\{[^}]*\}\s*$/.test(t)) return true; // one-line CSS rule
  if (/^[a-z-]+:\s[^.]*;$/.test(t)) return true;                 // css property;
  if (/^@media\b/.test(t)) return true;
  if (/^(const|let|var|function|if|for|while|return|\/\/)\b/.test(t)) return true;
  if (/^[\w.]+\s*(=|\+=|\(\)).*;\s*(\/\/.*)?$/.test(t)) return true; // statement; // note
  if (/^[\w.]+\.\w+\(.*(\)\s*;|\{)\s*(\/\/.*)?$/.test(t)) return true;  // call(); or call(..., () => {
  return false;
}

/** Split notes into typed blocks. */
export function parseLesson(text) {
  const blocks = [];
  const push = (type, line) => {
    const last = blocks[blocks.length - 1];
    if (last && last.type === type && type !== 'h' && type !== 'p') last.items.push(line);
    else blocks.push({ type, items: [line] });
  };
  for (const para of text.split(/\n\s*\n/)) {
    for (const raw of para.split('\n')) {
      const line = raw.replace(/\s+$/, '');
      const t = line.trim();
      if (!t) continue;
      if (/^\*\*[^*]+\*\*$/.test(t)) push('h', t.slice(2, -2));
      else if (/^[•\-–]\s+/.test(t)) push('ul', t.replace(/^[•\-–]\s+/, ''));
      else if (/^\d+[.)]\s+/.test(t)) push('ol', t.replace(/^\d+[.)]\s+/, ''));
      else if (isCodeLine(line)) push('code', line);
      else push('p', t);
    }
    blocks.push({ type: 'break' });
  }
  return blocks.filter((b, i, a) => b.type !== 'break' || (i > 0 && a[i - 1].type !== 'break'));
}

function Inline({ text }) {
  // **bold** and <tag> snippets inside a line
  const parts = text.split(/(\*\*[^*]+\*\*|<[^>\s][^>]*>)/g).filter(Boolean);
  return parts.map((part, i) => {
    if (part.startsWith('**')) return <strong key={i} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
    if (/^<[^>]+>$/.test(part)) return <code key={i} className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[0.85em] text-primary">{part}</code>;
    return <span key={i}>{part}</span>;
  });
}

export default function LessonContent({ text }) {
  const blocks = parseLesson(text);
  return (
    <div className="text-[15px] leading-7 text-muted-foreground">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'h':
            return <h3 key={i} className="mt-7 mb-2 text-base font-bold text-foreground first:mt-0">{b.items[0]}</h3>;
          case 'ul':
            return (
              <ul key={i} className="my-3 space-y-1.5">
                {b.items.map((it, j) => (
                  <li key={j} className="flex gap-3"><span className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-primary" /><span><Inline text={it} /></span></li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={i} className="my-3 space-y-1.5">
                {b.items.map((it, j) => (
                  <li key={j} className="flex gap-3"><span className="w-5 shrink-0 font-semibold text-primary">{j + 1}.</span><span><Inline text={it} /></span></li>
                ))}
              </ol>
            );
          case 'code':
            return (
              <pre key={i} className="my-3 overflow-x-auto rounded-lg border border-border bg-black/40 p-4 font-mono text-[13px] leading-6 text-foreground/90">
                <code>{b.items.join('\n')}</code>
              </pre>
            );
          case 'p':
            return <p key={i} className="my-3"><Inline text={b.items[0]} /></p>;
          default:
            return null;
        }
      })}
    </div>
  );
}
