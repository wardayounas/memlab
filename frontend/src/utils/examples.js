const allocate = (process, size) => ({ type: 'allocate', process, size });
const free = (process) => ({ type: 'free', process });

export const examples = {
  allocation: {
    'Textbook holes': {
      algorithm: 'first_fit',
      layout: [
        { size: 100 },
        { process: 'OS1', size: 10 },
        { size: 500 },
        { process: 'OS2', size: 10 },
        { size: 200 },
        { process: 'OS3', size: 10 },
        { size: 300 },
        { process: 'OS4', size: 10 },
        { size: 600 }
      ],
      operations: [allocate('P1', 212), allocate('P2', 417), allocate('P3', 112), allocate('P4', 426)]
    },
    'External fragmentation': {
      algorithm: 'first_fit',
      memorySize: 1024,
      operations: [
        allocate('P1', 300),
        allocate('P2', 200),
        allocate('P3', 300),
        free('P1'),
        allocate('P4', 400),
        free('P2'),
        allocate('P4', 400),
        allocate('P5', 80)
      ]
    },
    'Next Fit wraps around': {
      algorithm: 'next_fit',
      memorySize: 256,
      operations: [allocate('A', 100), allocate('B', 100), free('A'), allocate('C', 40), allocate('D', 60)]
    }
  },

  paging: {
    'TLB hits and misses': {
      pageSize: 1024,
      tlbSize: 2,
      pageTable: [5, 2, null, 7],
      addresses: [0, 1023, 1024, 3172, 0, 2048, 4096]
    },
    'Loop over two pages': {
      pageSize: 256,
      tlbSize: 2,
      pageTable: [3, 8, 1, 6],
      addresses: [10, 300, 20, 310, 30, 320, 40, 330]
    }
  },

  replacement: {
    "Belady's anomaly": { algorithm: 'fifo', frames: 3, references: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5] },
    'Textbook string': {
      algorithm: 'lru',
      frames: 3,
      references: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1]
    },
    'Second chance': { algorithm: 'clock', frames: 3, references: [1, 2, 3, 4, 2, 5, 2, 1, 2, 3] }
  }
};
