/** A run of answer text; `strong` marks text the model wrapped in **…**. */
export interface AnswerSpan {
  text: string;
  strong: boolean;
}

export type AnswerBlock =
  | { kind: 'heading'; spans: AnswerSpan[] }
  | { kind: 'paragraph'; spans: AnswerSpan[] }
  | { kind: 'list'; ordered: boolean; items: AnswerSpan[][] };

const BULLET = /^\s*[-*•]\s+/;
const NUMBERED = /^\s*\d+[.)]\s+/;
const HEADING = /^\s*#{1,6}\s+/;

/** Split **bold** markers into spans; stray markdown symbols are dropped, never rendered as HTML. */
export function parseInline(line: string): AnswerSpan[] {
  const spans: AnswerSpan[] = [];
  line.split(/(\*\*[^*]+\*\*)/g).forEach((part) => {
    if (!part) return;
    const bold = /^\*\*([^*]+)\*\*$/.exec(part);
    const text = (bold ? bold[1]! : part).replace(/\*\*|__|`/g, '');
    if (text) spans.push({ text, strong: Boolean(bold) });
  });
  return spans;
}

/** Turn the model's lightweight markdown into paragraphs, headings and lists. */
export function formatAnswer(text: string): AnswerBlock[] {
  const blocks: AnswerBlock[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length)
      blocks.push({ kind: 'paragraph', spans: parseInline(paragraph.join(' ')) });
    paragraph = [];
  };
  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const ordered = NUMBERED.test(line);
    if (ordered || BULLET.test(line)) {
      flush();
      const item = parseInline(line.replace(ordered ? NUMBERED : BULLET, ''));
      const last = blocks.at(-1);
      if (last?.kind === 'list' && last.ordered === ordered) last.items.push(item);
      else blocks.push({ kind: 'list', ordered, items: [item] });
      continue;
    }
    if (HEADING.test(line)) {
      flush();
      blocks.push({ kind: 'heading', spans: parseInline(line.replace(HEADING, '')) });
      continue;
    }
    // A line that is only bold text reads as a heading for the block below it.
    if (/^\*\*[^*]+\*\*:?$/.test(line)) {
      flush();
      blocks.push({ kind: 'heading', spans: parseInline(line.replace(/:$/, '')) });
      continue;
    }
    paragraph.push(line);
  }
  flush();
  return blocks;
}
