/**
 * Run only against the explicitly approved bsgOS Supabase Auth tenant.
 * Supply the password via a protected process environment, never as an argument,
 * source literal, VITE_ variable, GitHub commit, or build log.
 * Existing accounts are not modified. Review their access manually.
 */
import { createClient } from '@supabase/supabase-js'
const emails = ['jasleen@buildsetgrow.com', 'adam@buildsetgrow.com']
const { BSGOS_SUPABASE_URL: url, BSGOS_SUPABASE_ADMIN_KEY: key, BSGOS_INITIAL_PASSWORD: password, BSGOS_CONFIRM_PROJECT_REF: ref } = process.env
if (!url || !key || !password || !ref || new URL(url).hostname !== `${ref}.supabase.co`) throw Error('Explicit URL, matching confirmed project reference, admin key, and initial password are required.')
const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
const existing = new Set()
for (let page = 1; ; page++) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 100 })
  if (error) throw Error('Unable to retrieve account inventory; no account was changed.')
  for (const user of data.users) if (emails.includes(user.email?.toLowerCase())) existing.add(user.email.toLowerCase())
  if (data.users.length < 100) break
}
if (existing.size) throw Error('One or more requested users already exist. No accounts changed; verify those users and grant access manually.')
for (const email of emails) {
  const { error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { bsgos_access: true } })
  if (error) {
    console.error(`Provisioning stopped at ${email}; inspect the approved Auth tenant before retrying. No automatic reset or overwrite was attempted.`)
    process.exitCode = 1
    break
  }
  console.log(`Created and granted bsgOS access to ${email}`)
}
