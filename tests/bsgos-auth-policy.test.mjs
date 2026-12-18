import test from 'node:test'
import assert from 'node:assert/strict'
import { isAuthorizedOperator, isOperatorEmail } from '../src/bsgos/auth-policy.ts'

const valid = (email) => ({ email, email_confirmed_at: '2026-12-18T00:00:00Z', app_metadata: { bsgos_access: true } })
test('exact operator allowlist', () => {
  for (const email of ['jasleen@buildsetgrow.com', 'adam@buildsetgrow.com', ' ADAM@BUILDSETGROW.COM ']) assert.equal(isAuthorizedOperator(valid(email)), true)
  for (const email of ['dana@buildsetgrow.com', 'other@buildsetgrow.com', 'adam@buildsetgrow.com.evil.example', 'adam+other@buildsetgrow.com', '']) assert.equal(isOperatorEmail(email), false)
})
test('server-managed grant and verified email required', () => {
  assert.equal(isAuthorizedOperator(null), false)
  assert.equal(isAuthorizedOperator({ ...valid('adam@buildsetgrow.com'), email_confirmed_at: undefined }), false)
  assert.equal(isAuthorizedOperator({ ...valid('adam@buildsetgrow.com'), app_metadata: {}, user_metadata: { bsgos_access: true } }), false)
  assert.equal(isAuthorizedOperator({ ...valid('adam@buildsetgrow.com'), app_metadata: { bsgos_access: 'true' } }), false)
  assert.equal(isAuthorizedOperator(valid('other@buildsetgrow.com')), false)
})
