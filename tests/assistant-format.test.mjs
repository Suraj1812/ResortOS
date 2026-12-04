import test from 'node:test';
import assert from 'node:assert/strict';
import { formatAnswer } from '../libs/assistant/src/format-answer.ts';

test('assistant answers render markdown as structured blocks, not raw symbols', () => {
  const blocks = formatAnswer(
    'For your family of 10, I have one perfect match:\n\n**Poʻipū Beach House** (Kauaʻi)\n- **$1,120/night**\n- 5 bedrooms, sleeps 10\n\nWhich island interests you?',
  );
  assert.deepEqual(
    blocks.map((b) => b.kind),
    ['paragraph', 'paragraph', 'list', 'paragraph'],
  );
  assert.deepEqual(blocks[1].spans, [
    { text: 'Poʻipū Beach House', strong: true },
    { text: ' (Kauaʻi)', strong: false },
  ]);
  assert.equal(blocks[2].items.length, 2);
  assert.deepEqual(blocks[2].items[0], [{ text: '$1,120/night', strong: true }]);
  const rendered = JSON.stringify(blocks);
  assert.ok(!rendered.includes('**'));
});

test('numbered lists, headings and unmatched markers stay readable', () => {
  const blocks = formatAnswer('## Options\n1. Maui\n2. Kauaʻi\nA stray ** marker');
  assert.equal(blocks[0].kind, 'heading');
  assert.equal(blocks[1].kind, 'list');
  assert.equal(blocks[1].ordered, true);
  assert.equal(blocks[2].spans[0].text, 'A stray  marker');
});
