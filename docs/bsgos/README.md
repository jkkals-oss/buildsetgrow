# bsgOS frontend integration

Entry: /bsgOS/ (public marketing-site footer). The imported Magic Patterns workspace is deliberately a simulated prototype; it contains no live client data, credentials, agent execution, or actual integrations. The mock login and simulated MFA were removed.

## Authorization activation

On the approved BuildSetGrow/Bolt or dedicated bsgOS Supabase Auth tenant:
- Confirm its exact project and permission to provision users. Do not use ThePMNow or Synq.
- Configure the frontend's **publishable** Auth settings at build time:
  - VITE_BSGOS_SUPABASE_URL
  - VITE_BSGOS_SUPABASE_PUBLISHABLE_KEY
- Create exactly the requested operators (jasleen@buildsetgrow.com and adam@buildsetgrow.com) using the approved temporary password, with confirmed email and administrator-controlled app_metadata.bsgos_access=true. No public registration path in the application. Configure Auth signup/email verification/rate limits appropriately (do not change global settings on a shared tenant without review).
- The server-side provisioning helper scripts/provision-bsgos-operators.mjs reads BSGOS_SUPABASE_URL, BSGOS_SUPABASE_ADMIN_KEY, BSGOS_CONFIRM_PROJECT_REF and BSGOS_INITIAL_PASSWORD from a protected process environment. Do not commit the password, admin key or local env file, put them in VITE_ variables, or expose them in logs. The helper refuses to overwrite existing accounts. A partial run must be reconciled manually.
- For live activation, use different strong passwords for each operator and MFA if available; the requested shared initial password is unsuitable as a lasting production password and was not persisted anywhere.
- Missing Auth config, unconfirmed email, non-allowlisted account, missing server-managed grant, invalid session or failed user verification all deny UI access. The app checks the current user with the Auth server, not an editable client user-metadata flag. Sign-out clears the local session. No credential is embedded in the bundle.

## Security boundary

This is a static frontend prototype. Its UI is gated by verified Auth identity; its compiled JavaScript/CSS and synthetic fixtures remain publicly downloadable on a static host. The browser is not an authorization boundary for private data or actual operations. Before storing confidential information or enabling real tools, implement server-side authorization checks and RLS using approved identities and server-managed grants; additionally configure a hosting-side gate for protected route/assets if private frontend delivery is required. Do not treat the mock approval, release, integration or cost screens as real execution. If the current Bolt deployment does not support Auth configuration, leave bsgOS fail-closed until a suitable backend/host is authorized.

## Verification

Run npm ci, npm run build, and node --test tests/bsgos-auth-policy.test.mjs (Node 22+). Verify the public marketing page and footer, direct /bsgOS/ with missing configuration, the rejected unauthenticated session and wrong password, accepted credentials for each granted operator, rejection of an ungranted/non-allowlisted account, refresh/session expiry and real sign-out on the configured target. Browser verification of real provider accounts is required before publish. No deployment, database changes or paid service creation are performed by this repository change.

## Simplified prototype revision

The workspace now has three primary tabs (Active, Closed, Reusable Packages), global approval/new-project/settings controls, closed project records and change-request forms, a contextual command center, and a settings hub. The package registry shows simulated discovery, packaging and qualification states; new project intake visualizes a simulated PRD/prototype package cross-reference before the build plan. No actual package extraction, model execution, repository dispatch, database write, spending or release is activated by these controls. The existing Auth provider configuration, secure account provisioning, session verification and footer are unchanged.

In addition to the existing authorization policy tests, run `node --test tests/bsgos-navigation.test.mjs` to render the authenticated prototype screens and verify the primary navigation and visible simulation identification. This does not replace live browser/login verification on Bolt.
