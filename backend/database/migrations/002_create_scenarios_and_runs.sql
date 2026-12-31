CREATE TABLE scenarios (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  module VARCHAR(20) NOT NULL CHECK (module IN ('allocation', 'paging', 'replacement')),
  workload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX scenarios_by_user ON scenarios (user_id, updated_at DESC);

CREATE TABLE runs (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  scenario_id INTEGER NOT NULL REFERENCES scenarios(id) ON DELETE CASCADE,
  workload JSONB NOT NULL,
  trace JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX runs_by_scenario ON runs (scenario_id, created_at DESC);
