# Design notes

## One simulation, start to finish

1. The browser sends a workload to `POST /api/simulations` with a login token.
2. The API checks the token and validates the workload against a schema.
3. `runCore.js` starts the engine with `spawn`, without a shell, and writes the workload to its stdin.
4. The engine reads the workload with `read`, simulates it, and sends the trace to stdout with `write`.
5. The API returns the trace. When it belongs to a saved scenario, the trace is stored in `runs` first.
6. The browser draws the trace one step at a time. It never works out a placement or a fault itself.

A new process for every workload means no state is shared between simulations. A stuck engine is killed after 5 seconds.

## The engine

| File | Role |
|---|---|
| `main.cpp` | Reads the workload, picks the module, sets the exit code |
| `io.cpp` | `read` and `write` loops that handle partial transfers and interrupts |
| `input.cpp` | Range and type checks shared by all modules |
| `allocation.cpp` | Ordered block list, the four fits, splitting and merging |
| `paging.cpp` | Page table and TLB |
| `replacement.cpp` | Frames and the four replacement algorithms |

Exit code 0 means success, 2 means the workload was rejected, and 1 means the engine itself failed. Messages go to stderr.

### Allocation

Memory is a `std::list` of blocks ordered by address. An empty process name marks a hole. A list suits this because splitting and merging insert and erase next to a known position.

- **First Fit** scans from address 0 and stops at the first hole that fits.
- **Next Fit** does the same but starts from a cursor left at the end of the last allocation, and wraps around.
- **Best Fit** checks every hole and keeps the smallest that fits.
- **Worst Fit** checks every hole and keeps the largest.

Freeing a block merges it with a free neighbour on either side, so two holes are never adjacent. External fragmentation is total free memory minus the largest hole.

### Paging

The page number is `address / pageSize` and the offset is `address % pageSize`. The TLB is checked first. On a miss the page table is read, and a valid mapping goes into the TLB, replacing the least recently used entry when it is full. Pages with no frame, or past the end of the table, are reported as invalid.

### Page replacement

| Algorithm | What it tracks | Page it evicts |
|---|---|---|
| FIFO | Queue of frames in load order | The one loaded first |
| LRU | Step each page was last used | The one unused for longest |
| Optimal | Next use, found by scanning ahead | The one needed furthest in the future, or never |
| Clock | A reference bit per frame and a hand | The first with bit 0, clearing bits set to 1 on the way |

Optimal needs to know the future, so it is a benchmark and not something a real system can run.

## The database

```
users  1---*  scenarios  1---*  runs
```

A scenario is a named workload. A run keeps its own copy of the workload next to the trace, so editing a scenario later does not change what an old run shows. Deleting a user removes their scenarios, and deleting a scenario removes its runs. Every query filters by the logged-in user.

## Checks at both ends

The API rejects malformed input before starting a process. The engine repeats the checks because it can also be run on its own.

| Input | Limit |
|---|---|
| Memory | 1 to 1048576 KB |
| Operations | 100 |
| Page size | Power of two, 2 to 65536 |
| Page table | 256 entries |
| TLB | 1 to 16 entries |
| Addresses | 100 |
| Frames | 1 to 10 |
| References | 500 |

## Security

- Passwords are hashed with bcrypt.
- Login tokens last 12 hours.
- Twenty failed logins from one address in 15 minutes block further attempts.
- Each user can run 120 simulations a minute.
- The database port is not published, and the API container does not run as root.
