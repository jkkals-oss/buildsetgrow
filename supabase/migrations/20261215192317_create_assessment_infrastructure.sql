/*
# Business Growth Assessment infrastructure (tables + AI config)

1. New Tables
- `assessment_responses` — one row per submitted assessment.
  - `id` (uuid, primary key, auto-generated)
  - `created_at` (timestamptz, defaults to now)
  - `updated_at` (timestamptz, defaults to now)
  - `assessment_version` (text, not null) — version of the assessment frontend/logic
  - `responses` (jsonb, not null) — raw deterministic answers
  - `results` (jsonb, not null) — deterministic scoring results computed in-app
  - `recommendations` (jsonb, nullable) — AI-generated recommendations (null until generated)
  - `generation_status` (text, not null, default 'pending') — pending | generating | complete | failed
  - `is_sample` (boolean, not null, default false) — marks demo/sample submissions
  - `idempotency_key` (text, unique, not null) — client-generated key preventing duplicate generation

- `assessment_ai_usage` — one row per AI model call (audit/billing trail).
  - `id` (uuid, primary key, auto-generated)
  - `assessment_id` (uuid, not null) — references assessment_responses(id)
  - `model` (text, not null) — model identifier used
  - `input_tokens` (integer, not null, default 0)
  - `output_tokens` (integer, not null, default 0)
  - `reserved_cost_usd` (numeric(10,6), not null, default 0) — cost budgeted before the call
  - `actual_cost_usd` (numeric(10,6), not null, default 0) — estimated cost after the call
  - `request_status` (text, not null) — e.g. ok | error | skipped
  - `created_at` (timestamptz, defaults to now)

- `assessment_ai_config` — single-row runtime configuration for AI features.
  - `id` (integer primary key, always 1) — singleton row
  - `ai_enabled` (boolean, not null, default false)
  - `model` (text, not null) — model identifier to use when enabled
  - `daily_spending_limit_usd` (numeric(10,2), not null, default 1.00)
  - `monthly_spending_limit_usd` (numeric(10,2), not null, default 10.00)
  - `max_output_tokens` (integer, not null, default 1024)
  - `updated_at` (timestamptz, defaults to now)

2. Security
- RLS enabled on all three tables.
- NO grants and NO policies for `anon` or `authenticated`: anonymous visitors have
  zero direct access through the Data API. All access happens server-side only via
  edge functions using the service role.
- `service_role` granted SELECT/INSERT/UPDATE on all three tables for the edge
  function; USAGE on the idempotency-key lookup does not need a sequence grant
  (uuid primary keys use gen_random_uuid(), no sequences involved).

3. Notes
- AI is intentionally disabled (`ai_enabled = false`) at provisioning time.
- Spending limits seeded at $1/day and $10/month per product direction.
*/

CREATE TABLE IF NOT EXISTS assessment_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  assessment_version text NOT NULL,
  responses jsonb NOT NULL,
  results jsonb NOT NULL,
  recommendations jsonb,
  generation_status text NOT NULL DEFAULT 'pending',
  is_sample boolean NOT NULL DEFAULT false,
  idempotency_key text NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS assessment_ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES assessment_responses(id),
  model text NOT NULL,
  input_tokens integer NOT NULL DEFAULT 0,
  output_tokens integer NOT NULL DEFAULT 0,
  reserved_cost_usd numeric(10,6) NOT NULL DEFAULT 0,
  actual_cost_usd numeric(10,6) NOT NULL DEFAULT 0,
  request_status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS assessment_ai_config (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  ai_enabled boolean NOT NULL DEFAULT false,
  model text NOT NULL DEFAULT 'gpt-4o-mini',
  daily_spending_limit_usd numeric(10,2) NOT NULL DEFAULT 1.00,
  monthly_spending_limit_usd numeric(10,2) NOT NULL DEFAULT 10.00,
  max_output_tokens integer NOT NULL DEFAULT 1024,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE assessment_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_ai_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_ai_config ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON assessment_responses FROM anon, authenticated;
REVOKE ALL ON assessment_ai_usage FROM anon, authenticated;
REVOKE ALL ON assessment_ai_config FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON assessment_responses TO service_role;
GRANT SELECT, INSERT ON assessment_ai_usage TO service_role;
GRANT SELECT, UPDATE ON assessment_ai_config TO service_role;

CREATE INDEX IF NOT EXISTS idx_assessment_responses_idempotency
  ON assessment_responses (idempotency_key);
CREATE INDEX IF NOT EXISTS idx_assessment_ai_usage_assessment
  ON assessment_ai_usage (assessment_id);

INSERT INTO assessment_ai_config (id, ai_enabled, model, daily_spending_limit_usd, monthly_spending_limit_usd, max_output_tokens)
VALUES (1, false, 'gpt-4o-mini', 1.00, 10.00, 1024)
ON CONFLICT (id) DO NOTHING;
