-- One authorized live-generation setup on config row 1 (Management, max $1, single generation).
-- Sets candidate timing (provider 120000 / lifetime 135000), candidate model
-- (gpt-6.3-astra, 8192 output tokens), and the astra-standard-v1 tariff approval
-- with a finite 24-hour UTC expiry. Daily/monthly limits stay at $1/$10. AI
-- admission itself stays disabled here; provider/ingress env switches are
-- managed separately. This does not touch usage, responses or reservations.
update public.assessment_ai_config
set model = 'gpt-6.3-astra',
    max_output_tokens = 8192,
    provider_ms = 120000,
    lifetime_ms = 135000,
    approved_tariff = 'astra-standard-v1',
    tariff_until = to_char((now() at time zone 'utc') + interval '24 hours', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')::timestamptz,
    updated_at = now()
where id = 1
  and ai_enabled = false
  and approved_tariff is null
  and tariff_until is null;
