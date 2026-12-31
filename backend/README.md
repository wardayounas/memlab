# MemLab API

Express API that checks requests, runs the C++ engine and stores results in PostgreSQL. It contains no memory-management logic of its own.

## Run it without Docker

Needs Node.js 22 or newer, PostgreSQL and a built engine (`make -C ../cpp-core`).

```bash
npm install
cp .env.example .env
npm run migrate
npm run seed
npm run dev
```

## Settings

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Signs login tokens. If it is missing, a random one is used and restarting the API logs everyone out |
| `DEMO_PASSWORD` | Password of the demo account. If it is missing, no demo account is created |
| `PORT` | Defaults to 4000 |
| `CORE_PATH` | Engine binary, defaults to `../cpp-core/build/memlab` |
| `CORE_TIMEOUT_MS` | Time limit for one simulation, defaults to 5000 |

## Endpoints

Everything except health, register and login needs an `Authorization: Bearer <token>` header.

| Method and path | Body | Result |
|---|---|---|
| `GET /api/health` | | State of the database and the engine |
| `POST /api/auth/register` | `name, email, password` | Token and user |
| `POST /api/auth/login` | `email, password` | Token and user |
| `GET /api/auth/me` | | Signed-in user |
| `POST /api/simulations` | `workload` | Trace, not stored |
| `POST /api/simulations/compare` | `workload` | One trace per algorithm |
| `POST /api/simulations/sweep` | `workload` | Faults for each frame count |
| `GET /api/scenarios` | | Your scenarios |
| `POST /api/scenarios` | `name, workload` | New scenario |
| `GET /api/scenarios/:id` | | Scenario and its runs |
| `PUT /api/scenarios/:id` | `name, workload` | Updated scenario |
| `DELETE /api/scenarios/:id` | | Removes the scenario and its runs |
| `POST /api/scenarios/:id/runs` | | Runs the stored workload and saves the trace |
| `GET /api/scenarios/:id/runs/:runId` | | One saved trace |

Workload examples are in `tests/samples`. Errors are always `{ "error": "message" }`.

| Status | Meaning |
|---|---|
| 400 | The request is malformed |
| 401 | Not logged in, or the session expired |
| 404 | Not found, or it belongs to someone else |
| 422 | The engine rejected the workload |
| 429 | Too many requests |
| 503 | The engine is not available |
| 504 | The engine ran past its time limit |

## Tests

`npm test` needs `DATABASE_URL` and a built engine. It uses the real database and binary.
