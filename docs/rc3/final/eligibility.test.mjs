import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixture.mjs";
import { prepare, personalizationEligible } from "../../../shared/assessment/v1/ranges.mjs";
import { prepare as prior } from "../../../shared/assessment/v1/rc3.mjs";
import { readFileSync } from "node:fs";
import legacy from "../../../bolt/assessment.json" with {type:"json"};
const withDescription = value => {
  const raw = {...fixture, answers:{...fixture.answers,businessDescription:value}};
  if(value===undefined) delete raw.answers.businessDescription;
  return raw;
};
test("missing and blank normalize to the same immutable deterministic assessment",async()=>{
  const empty=await prepare(withDescription(""));
  for(const value of [undefined,""," \t\r\n","\u00a0\u2000\u2028\ufeff"]){
    const p=await prepare(withDescription(value));
    assert.deepEqual(p,empty);
    assert.equal(personalizationEligible(p.request.answers),false);
  }
  const valid=await prepare(withDescription("  Cafe\u0301 serves local customers.  "));
  assert.equal(valid.request.answers.businessDescription,"Café serves local customers.");
  assert.equal(personalizationEligible(valid.request.answers),true);
  assert.deepEqual(valid.results,empty.results);
  assert.notEqual(valid.snapshotDigest,empty.snapshotDigest);
  assert.equal(personalizationEligible((await prepare(withDescription("a".repeat(500)))).request.answers),true);
  for(const value of [null,42,"a".repeat(501),"\u0000"]) await assert.rejects(prepare(withDescription(value)),{code:"INVALID_ANSWERS"});
});
test("historical preparation and recovery identity unchanged",async()=>{
  for(const intent of ["submit","recover"]){
    const raw={...legacy,intent};
    assert.deepEqual(await prepare(raw),await prior(raw));
  }
});
test("SQL whitespace set equals JS trim over BMP",()=>{
  const sql=readFileSync("supabase/migrations/20261220000000_personalization_eligibility.sql","utf8");
  const codes=sql.match(/U&'([^']+)'/)[1].split("\\").filter(Boolean).map(s=>parseInt(s,16));
  for(let i=0;i<=65535;i++)assert.equal(String.fromCharCode(i).trim()==="",codes.includes(i),String(i));
});
