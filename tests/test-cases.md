# Worked traces

These are the expected results the engine is checked against. The workloads are in `tests/samples` and the checks are in `cpp-core/tests/run_tests.cpp`.

## Allocation: textbook holes

Free holes, in order: 100, 500, 200, 300 and 600 KB. Requests: P1 = 212, P2 = 417, P3 = 112, P4 = 426 KB.

| Algorithm | P1 | P2 | P3 | P4 |
|---|---|---|---|---|
| First Fit | 500 hole | 600 hole | rest of 500 | fails |
| Best Fit | 300 hole | 500 hole | 200 hole | 600 hole |
| Worst Fit | 600 hole | 500 hole | rest of 600 | fails |
| Next Fit | 500 hole | 600 hole | rest of 600 | fails |

Only Best Fit places all four.

## Allocation: external fragmentation

Memory is 1024 KB, First Fit.

| Step | Operation | Result | Total free | Largest hole | External fragmentation |
|---|---|---|---|---|---|
| 1 | allocate P1 300 | at 0 | 724 | 724 | 0 |
| 2 | allocate P2 200 | at 300 | 524 | 524 | 0 |
| 3 | allocate P3 300 | at 500 | 224 | 224 | 0 |
| 4 | free P1 | no merge | 524 | 300 | 224 |
| 5 | allocate P4 400 | fails, 524 is free but not in one piece | 524 | 300 | 224 |
| 6 | free P2 | merges into 500 | 724 | 500 | 224 |
| 7 | allocate P4 400 | at 0 | 324 | 224 | 100 |
| 8 | allocate P5 80 | at 400 | 244 | 224 | 20 |

## Paging: address translation

Page size 1024, page table `[5, 2, invalid, 7]`, TLB with 2 entries.

| Address | Page | Offset | TLB | Physical address |
|---|---|---|---|---|
| 0 | 0 | 0 | miss | 5 x 1024 + 0 = 5120 |
| 1023 | 0 | 1023 | hit | 5 x 1024 + 1023 = 6143 |
| 1024 | 1 | 0 | miss | 2 x 1024 + 0 = 2048 |
| 3172 | 3 | 100 | miss, replaces page 0 | 7 x 1024 + 100 = 7268 |
| 0 | 0 | 0 | miss, replaces page 1 | 5120 |
| 2048 | 2 | 0 | miss | invalid, page 2 has no frame |
| 4096 | 4 | 0 | miss | invalid, past the end of the table |

## Replacement: Belady's anomaly with FIFO

Reference string `1 2 3 4 1 2 5 1 2 3 4 5`.

| Page | 1 | 2 | 3 | 4 | 1 | 2 | 5 | 1 | 2 | 3 | 4 | 5 | Faults |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 frames | F | F | F | F | F | F | F | hit | hit | F | F | hit | 9 |
| 4 frames | F | F | F | F | hit | hit | F | F | F | F | F | F | 10 |

## Replacement: comparing algorithms

Reference string `7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1` with 3 frames.

| FIFO | LRU | Optimal | Clock |
|---|---|---|---|
| 15 faults | 12 faults | 9 faults | 14 faults |

## Tie-breaking

- Best Fit and Worst Fit: equal holes go to the lowest address.
- Optimal: if several pages are never used again, the lowest frame number is evicted.
- Clock: a page is loaded with its reference bit set to 1 and the hand moves to the next frame.

## Rejected input

Exit code 2 with a message on stderr: empty input, broken JSON, unknown module or algorithm, sizes that are zero, negative, decimal or too large, a page size that is not a power of two, an empty operation list, and more than 500 references.
