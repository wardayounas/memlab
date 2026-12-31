export const ALGORITHMS = {
  allocation: { first_fit: 'First Fit', best_fit: 'Best Fit', worst_fit: 'Worst Fit', next_fit: 'Next Fit' },
  replacement: { fifo: 'FIFO', lru: 'LRU', optimal: 'Optimal', clock: 'Clock' }
};

export const MODULES = {
  allocation: { title: 'Memory allocation', path: '/allocation' },
  paging: { title: 'Address translation', path: '/paging' },
  replacement: { title: 'Page replacement', path: '/paging/replacement' }
};

export const algorithmName = (module, algorithm) => ALGORITHMS[module]?.[algorithm] ?? '';

export function formatDate(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export function summarise(module, summary) {
  if (module === 'replacement') return `${plural(summary.faults, 'fault')}, ${plural(summary.hits, 'hit')}`;
  if (module === 'paging') return `${plural(summary.tlbHits, 'TLB hit')}, ${summary.invalid} invalid`;
  return `${summary.failures} failed, ${summary.externalFragmentation} KB fragmented`;
}
