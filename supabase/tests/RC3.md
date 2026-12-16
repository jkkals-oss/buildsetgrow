# RC3 backend review candidate

Run `supabase/tests/rc3.sh` from the repository root as a non-root user with Git, Node 24, pg 8 resolvable by Node, Deno 2, initdb and pg_ctl. Use a clean environment with no database or provider credentials. The runner creates a private disposable socket-only cluster, synthetic roles and fixtures. Never run individual SQL suites against shared data. See [execution log](rc3-results.txt) and [manifest](../../shared/assessment/v1/integration.json). The historical intelligence bindings remain evidence only.

## Developer results

Node 24.22.3, Deno 2.9.9, PostgreSQL 19.0. Final run passed. An initial 110 ms synthetic deadline case reached provider but missed finish. It passed on reruns without changing deadlines. The real-time test substitutes the pinned legacy prompt for the historical placeholder in memory because a mismatched prompt now disables claims. The runner exercises the original schema before upgrading a populated database. Separately, the inherited authority and integration suites passed on a fresh cluster with all three assessment migrations installed.

The production entry point loads both static prompts. The service checks prompt bytes against Git blob IDs before claiming. Schema and validator are static imports checked against the manifest at qualification time. Verify packaged files again before release. The service-only RPC checks declared bindings on configured submissions. The legacy RPC fixes version 0.1.2 and supplies historical identities for the inherited empty artifact fixture. A missing or mismatched prompt yields AI_UNCONFIGURED for new enabled submissions. Recovery validates stored output without requiring a generation provider.

## Review and rollback

- Thread 1 should review the shared locking, version selection, artifact packaging, grants, retention and rollback. Close ingress and drain before the rollback SQL. Restore the legacy Edge build before reopening. Rollback revokes service access to the successor RPC while keeping the expanded constraint and shared authority for legacy callers. RC3 data stays stored and subject to normal retention. The rollback file includes the re-enable grant.
- Thread 3 should bind the report to the current locally prepared immutable snapshot, discard stale responses, and verify plain-text display, consent, privacy, conditional interval presentation and local-only export. The projection trusts the locally prepared digest. It cannot authenticate a caller-fabricated local snapshot or redact generated prose.
- Thread 4 should independently repeat mixed-version races, expiry, terminal fencing, usage, COM-29 arithmetic, CC and PDF controls, negative report cases and timing under load. Review contradiction handling against Thread 2 evidence. Mechanical checks do not establish model quality.

No browser/PDF, hosted gateway, PostgREST, actual Edge packaging, live provider, production credential, deployment or managed database checks were performed. Mock integration calls the service with direct service-role SQL. Verified client identity remains unwired at ingress. No activation authority.
