import assert from 'node:assert/strict';
import test from 'node:test';
import { drafts, parseOperation } from '../src/utils/drafts.js';
import { examples } from '../src/utils/examples.js';

test('every example survives a trip through the form', () => {
  for (const [module, items] of Object.entries(examples)) {
    for (const [name, workload] of Object.entries(items)) {
      const { toDraft, toWorkload } = drafts[module];
      assert.deepEqual(toWorkload(toDraft(workload)), { module, ...workload }, name);
    }
  }
});

test('reference strings accept commas, spaces and new lines', () => {
  const draft = { algorithm: 'fifo', frames: '3', references: '1, 2,3\n4;5  6\n' };
  assert.deepEqual(drafts.replacement.toWorkload(draft).references, [1, 2, 3, 4, 5, 6]);
});

test('bad fields are explained', () => {
  const { toWorkload } = drafts.replacement;
  const draft = { algorithm: 'fifo', frames: '3', references: '1 2 3' };
  assert.throws(() => toWorkload({ ...draft, frames: '0' }), /Frames must be a whole number from 1 to 10/);
  assert.throws(() => toWorkload({ ...draft, references: ' ' }), /at least one page reference/);
  assert.throws(() => toWorkload({ ...draft, references: '1 two' }), /Each page must be/);
  assert.throws(() => toWorkload({ ...draft, references: '1 -2' }), /Each page must be/);
  assert.throws(() => toWorkload({ ...draft, references: '1 '.repeat(501) }), /at most 500/);
  assert.throws(() => parseOperation({ type: 'allocate', process: 'P 1', size: '5' }), /Process names/);
  assert.throws(() => parseOperation({ type: 'allocate', process: 'P1', size: '2.5' }), /Size must be/);
});

test('a dash in the page table means an invalid page', () => {
  const draft = { pageSize: '1024', tlbSize: '2', pageTable: '5, -, 7', addresses: '0' };
  assert.deepEqual(drafts.paging.toWorkload(draft).pageTable, [5, null, 7]);
});
