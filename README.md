# MemLab

A web app that shows how an operating system manages memory. You enter a workload, step through it, and read why each decision was made. Then you compare the same workload under every other algorithm.

Operating Systems Lab (CC323L), University of Management and Technology, Lahore.

![Best Fit choosing the smallest hole that is big enough](docs/images/allocation.jpg)

## What it covers

| Module | Contents |
|---|---|
| Allocation | First Fit, Best Fit, Worst Fit and Next Fit, with splitting, merging and external fragmentation |
| Address translation | Page size, page table, TLB hits and misses, invalid pages |
| Page replacement | FIFO, LRU, Optimal and Clock, on typed or uploaded reference strings |

Every algorithm is written in C++. The API and the website only pass workloads in and show the results.

## Start it

You need Docker.

```bash
docker compose up --build
```

Open http://localhost:8080 and create an account, or use the sample one: `demo@memlab.test` with password `memlab-demo`.

If port 8080 is taken, run `HTTP_PORT=8090 docker compose up --build`.

## Try Belady's anomaly

1. Open **Page replacement** in the sidebar. The string `1 2 3 4 1 2 5 1 2 3 4 5` is already filled in.
2. Press **Play** to watch it, then **Compare**.
3. FIFO has 9 faults with 3 frames and 10 with 4. The chart marks the point where an extra frame makes things worse.

![Stepping through LRU page replacement](docs/images/replacement.jpg)

## How it fits together

```
browser  --REST-->  Express API  --JSON over pipes-->  C++ engine
                         |
                     PostgreSQL
```

| Folder | Contents |
|---|---|
| `cpp-core` | The engine, its Makefile and tests |
| `backend` | Express API, migrations and seed data ([details](backend/README.md)) |
| `frontend` | React app |
| `tests` | Sample workloads and [worked traces](tests/test-cases.md) |
| `docs` | [Design notes](docs/design.md) and [deployment](docs/deployment.md) |

## Use the engine alone

It reads one workload from stdin and writes the trace to stdout.

```bash
cd cpp-core
make
./build/memlab < ../tests/samples/belady-3-frames.json
```

## Tests

| Part | Command | Needs |
|---|---|---|
| Engine | `make -C cpp-core test` | g++ and make |
| API | `npm test` in `backend` | `DATABASE_URL` and a built engine |
| Frontend | `npm test` in `frontend` | Node.js 22 or newer |

GitHub Actions runs all of them on every pull request, checks the engine for memory errors, and starts the whole stack with Docker Compose.
