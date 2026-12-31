const MAX_MEMORY = 1048576;
const PROCESS_NAME = /^[A-Za-z0-9_-]{1,12}$/;

const split = (text) => text.split(/[\s,;]+/).filter(Boolean);

function whole(text, label, min, max) {
  const value = Number(text);
  if (!/^\d+$/.test(String(text).trim()) || value < min || value > max) {
    throw new Error(`${label} must be a whole number from ${min} to ${max}.`);
  }
  return value;
}

function list(text, label, max) {
  const items = split(text);
  if (items.length === 0) throw new Error(`Enter at least one ${label}.`);
  if (items.length > max) throw new Error(`Enter at most ${max} ${label}s. You have ${items.length}.`);
  return items;
}

export function parseOperation({ type, process, size }) {
  const name = process.trim();
  if (!PROCESS_NAME.test(name)) throw new Error('Process names use 1 to 12 letters, digits, - or _.');
  if (type === 'free') return { type, process: name };
  return { type, process: name, size: whole(size, 'Size', 1, MAX_MEMORY) };
}

function parseLayout(text) {
  return list(text, 'block', 50).map((item) => {
    const [size, process] = item.split(':').reverse();
    if (process === undefined) return { size: whole(size, 'Each hole', 1, MAX_MEMORY) };
    if (!PROCESS_NAME.test(process)) throw new Error(`"${item}" should look like OS:50.`);
    return { process, size: whole(size, `The size of ${process}`, 1, MAX_MEMORY) };
  });
}

export const drafts = {
  allocation: {
    toWorkload(draft) {
      if (draft.operations.length === 0) throw new Error('Add at least one operation.');
      return {
        module: 'allocation',
        algorithm: draft.algorithm,
        ...(draft.start === 'layout'
          ? { layout: parseLayout(draft.layout) }
          : { memorySize: whole(draft.memorySize, 'Memory size', 1, MAX_MEMORY) }),
        operations: draft.operations
      };
    },
    toDraft: (workload) => ({
      algorithm: workload.algorithm,
      start: workload.layout ? 'layout' : 'empty',
      memorySize: String(workload.memorySize ?? 1024),
      layout: (workload.layout ?? [])
        .map((block) => (block.process ? `${block.process}:${block.size}` : block.size))
        .join(', '),
      operations: workload.operations
    })
  },

  paging: {
    toWorkload: (draft) => ({
      module: 'paging',
      pageSize: Number(draft.pageSize),
      tlbSize: whole(draft.tlbSize, 'TLB entries', 1, 16),
      pageTable: list(draft.pageTable, 'page table entry', 256).map((frame) =>
        frame === '-' ? null : whole(frame, 'Each frame', 0, 65535)
      ),
      addresses: list(draft.addresses, 'address', 100).map((address) => whole(address, 'Each address', 0, 2147483647))
    }),
    toDraft: (workload) => ({
      pageSize: String(workload.pageSize),
      tlbSize: String(workload.tlbSize),
      pageTable: workload.pageTable.map((frame) => frame ?? '-').join(', '),
      addresses: workload.addresses.join(', ')
    })
  },

  replacement: {
    toWorkload: (draft) => ({
      module: 'replacement',
      algorithm: draft.algorithm,
      frames: whole(draft.frames, 'Frames', 1, 10),
      references: list(draft.references, 'page reference', 500).map((page) => whole(page, 'Each page', 0, 9999))
    }),
    toDraft: (workload) => ({
      algorithm: workload.algorithm,
      frames: String(workload.frames),
      references: workload.references.join(' ')
    })
  }
};
