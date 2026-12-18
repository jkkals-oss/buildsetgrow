# GitHub connection — metadata discovery v1

This is a dedicated server-side GitHub App connection, separate from the
ChatGPT connector. It is not a GitHub sign-in replacement.

## GitHub setup (operator)
1. On the account owning the repositories, open Settings → Developer settings
   → GitHub Apps → New GitHub App. Name it e.g. bsgOS Engineering (unique),
   homepage https://buildsetgrow.com/bsgOS/, no callback or webhook required.
   Turn off Active under webhook. Choose Only on this account.
2. Start with repository Metadata read-only. If GitHub needs a repository
   permission to offer selected-repository installation, choose Contents
   read-only (never write); the connector's token is restricted to metadata
   read regardless. No organization or account permissions.
3. Install App → choose only selected repositories; initially choose
   jkkals-oss/buildsetgrow. Record App ID and installation ID, visible in the
   installation settings URL. Generate the private key and download it.
4. Set these values in the existing Bolt Database / Supabase **Edge Function
   secrets**, never in frontend variables, Git, messages, or logs:
   - BSG_GITHUB_APP_ID
   - BSG_GITHUB_INSTALLATION_ID
   - BSG_GITHUB_PRIVATE_KEY (entire downloaded PEM)
   - Optional BSG_GITHUB_ALLOWED_ORIGINS (comma-separated exact HTTPS preview
     origins, no path; production origins already allowed).
   Use the same already-authorized tenant as the bsgOS operator login.
5. Deploy only supabase/functions/bsgos-github-status including the shared
   operator policy dependency. Keep verify_jwt enabled; the function also
   fetches the current user directly from Auth and requires the exact operator
   allowlist, confirmed email and administrator-granted bsgos_access.
   Supabase supplies SUPABASE_URL and its public API key.
6. Pull the branch into Bolt and open bsgOS → Settings → Integrations →
   Verify connection. Only a successful live response shows Connected.
   Confirm the repo list equals the intended installation, test both authorized
   accounts and an unauthenticated/ungranted rejection. No repo or data is
   imported or changed. Do not enable autonomous execution.

## Boundaries
- Server signs a short-lived RS256 App JWT, obtains a metadata-read installation
  token, checks returned permission scope, and lists up to 500 selected repos.
- The browser receives only repository ID, full name, visibility and default
  branch. No token, private key or raw provider errors are returned.
- No repo creation, source reads, Git writes, CI, deployment or spend.
- No persistent connection status, periodic polling, webhooks, or client-side
  secrets. An explicit operator action performs a fresh check.
- Auth rejection happens before GitHub is contacted. CORS is supplemental,
  not authorization; non-browser calls still require valid operator identity.
- The private key grants the app's installed privileges. Rotate/revoke it if
  exposed, and uninstall the app to disconnect. Do not add write permissions
  until a separately qualified scoped execution broker exists.
- Local tests use synthetic fixtures and a generated test-only RSA key.
  Real Bolt Edge deployment and GitHub credentials are not yet verified.

## Local qualification
node --test tests/bsgos-auth-policy.test.mjs tests/bsgos-navigation.test.mjs tests/bsgos-github-status.test.mjs
npm run build

GitHub App documentation:
https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation
https://docs.github.com/en/apps/using-github-apps/installing-your-own-github-app
Supabase function authentication:
https://supabase.com/docs/guides/functions/auth-headers
