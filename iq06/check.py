"""Offline only. Exercise the real CLI with synthetic responses and ephemeral CMS keys."""
from pathlib import Path
from tempfile import TemporaryDirectory
import base64
import json
import os
import subprocess
import sys
from unittest import TestCase, main

sys.path.insert(0,str(Path(__file__).resolve().parent))
from gate import ROOT, LOCK, TARGET, verified, policy, prepare, recipient, sha256
from execute import one, retain, GET, POST

approval=dict(GITHUB_ACTOR="jkkals-oss",GITHUB_TRIGGERING_ACTOR="jkkals-oss",
    GITHUB_WORKFLOW_SHA="a"*40,GITHUB_RUN_ID="123",APPROVED_RUN_ID="123",
    GITHUB_WORKFLOW_REF="jkkals-oss/buildsetgrow/.github/workflows/iq06-rc3.yml@refs/heads/qualification/iq06-rc3",GITHUB_RUN_ATTEMPT="1",GITHUB_EVENT_NAME="workflow_dispatch",
    GITHUB_REPOSITORY="jkkals-oss/buildsetgrow",GITHUB_REF="refs/heads/qualification/iq06-rc3",
    GITHUB_SHA="a"*40,APPROVED_SHA="a"*40,APPROVED_RUN="7",GITHUB_RUN_NUMBER="7",
    AUTHORIZATION_ID="offline-guard",ACTIVATION="APPROVE-QF-01-ONLY",OPERATION=TARGET,OBSERVED_USD="0")
model=dict(id=LOCK["model"],object="model")
zero=dict(contractVersion="0.1.3",diagnosis=dict(summary="Synthetic fixture only.",primaryConstraint="none_identified",
    constraintEvidenceRefs=[],findings=[],unknowns=[],conflicts=[]),disposition="no_immediate_investment",
    solutions=[],sequence=None,restraintRationale="Synthetic restraint.")
response=dict(status="completed",model=model["id"],id="resp_synthetic",service_tier="default",
    max_output_tokens=8192,reasoning=dict(effort="medium"),
    output=[dict(type="message",status="completed",content=[dict(type="output_text",text=json.dumps(zero))])],
    usage=dict(input_tokens=1000,output_tokens=1000,input_tokens_details=dict(cached_tokens=100),
               output_tokens_details=dict(reasoning_tokens=400)))


def certs(tmp):
    cert=tmp/"test.pem"
    private=tmp/"test.key"
    subprocess.run(["openssl","req","-x509","-newkey","rsa:3072","-nodes","-subj","/CN=offline.invalid",
        "-days","10","-keyout",private,"-out",cert],capture_output=True,check=True)
    data=cert.read_bytes()
    return recipient(tmp,dict(RECIPIENT_SHA=sha256(data).hexdigest(),RECIPIENT_B64=base64.b64encode(data)))


def decrypt(tmp,data):
    return subprocess.run(["openssl","cms","-decrypt","-binary","-inform","DER",
        "-recip",tmp/"test.pem","-inkey",tmp/"test.key"],input=data,capture_output=True,check=True).stdout


class Checks(TestCase):
    @classmethod
    def setUpClass(cls):
        tmp=TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.folder,cls.body=prepare(Path(tmp.name))

    def setUp(self):
        tmp=TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.tmp=Path(tmp.name)
        self.out=self.tmp/"state"

    def dispatch(self,preflight=model,generation=response,body=None):
        self.calls=[]
        def send(method,path,raw):
            self.calls.append((method,path))
            if method=="POST":
                self.assertEqual(raw,self.body)
            v=preflight if method=="GET" else generation
            if isinstance(v,Exception):
                raise v
            return 200,"req_synthetic",json.dumps(v).encode()
        return one(self.folder,body or self.body,self.out,"synthetic",send)

    def test_guard(self):
        policy(approval)
        for k in approval:
            with self.assertRaises(ValueError):
                policy({**approval,k:"" if k=="AUTHORIZATION_ID" else "wrong"})

    def test_integrity(self):
        path=self.tmp/"archive"
        path.write_bytes(b"changed")
        with self.assertRaises(ValueError):
            verified(path,LOCK["archive_sha256"])
        with self.assertRaises(ValueError):
            self.dispatch(body=b"substitution")
        self.assertEqual(self.calls,[("GET",GET)])

    def test_denied(self):
        for n,case in enumerate([dict(id="wrong",object="model"),TimeoutError(),{}]):
            self.out=self.tmp/str(n)
            with self.assertRaises(ValueError):
                self.dispatch(preflight=case)
            self.assertEqual(self.calls,[("GET",GET)])

    def test_first_only(self):
        record=self.dispatch()
        self.assertEqual(self.calls,[("GET",GET),("POST",POST)])
        self.assertEqual(record["validatedOutput"],zero)
        self.assertEqual(record["estimatedUsd"],0.04724)
        self.assertEqual(record["reasoningTokens"],400)
        with self.assertRaises(FileExistsError):
            self.dispatch()
        self.assertFalse(self.calls)

    def test_holds(self):
        for n,case in enumerate([TimeoutError(),dict(response,status="incomplete"),dict(response,model="wrong"),
                dict(response,usage=None),dict(response,output=[]),dict(response,service_tier="priority"),
                dict(response,usage=dict(input_tokens=4000000,output_tokens=1000))]):
            self.out=self.tmp/str(n)
            with self.assertRaises(ValueError):
                self.dispatch(generation=case)
            self.assertEqual(self.calls,[("GET",GET),("POST",POST)])
            self.assertEqual(len((self.out/"dispatch.ndjson").read_text().splitlines()),1)
            self.assertEqual(len(json.loads((self.out/"records.json").read_text())),1)

    def test_sealed_receipt(self):
        self.dispatch()
        cert=certs(self.tmp)
        dest=self.tmp/"fixture.cms"
        meta=dict(synthetic=True)
        retain(self.out,cert,dest,meta,"unused-secret-marker")
        data=dest.read_bytes()
        self.assertNotIn(b"Synthetic fixture",data)
        decoded=json.loads(decrypt(self.tmp,data))
        self.assertEqual(json.loads(decoded["files"]["records.json"])[0]["validatedOutput"],zero)
        with self.assertRaises(subprocess.CalledProcessError):
            decrypt(self.tmp,data[:-1]+bytes([data[-1]^1]))
        with self.assertRaises(FileExistsError):
            retain(self.out,cert,dest,meta,"unused-secret-marker")
        with self.assertRaises(ValueError):
            retain(self.out,cert,self.tmp/"leak.cms",meta,"Synthetic fixture")

    def test_release(self):
        from execute import verify_release
        from package import archive
        from unittest.mock import patch
        workflow=(ROOT/"protected.yml").read_bytes()
        env=dict(approval,APPROVED_PACKAGE=sha256(archive()).hexdigest(),
                 APPROVED_WORKFLOW=sha256(workflow).hexdigest())
        with patch("gate.verified",side_effect=lambda path,digest:verified(ROOT/"protected.yml",digest)), patch("subprocess.check_output",return_value=env["GITHUB_SHA"]):
            verify_release(env)
            for name in ("APPROVED_PACKAGE","APPROVED_WORKFLOW","GITHUB_SHA"):
                with self.assertRaises(ValueError):
                    verify_release({**env,name:"0"*64})

    def test_scope(self):
        registration=(ROOT/"registration.yml").read_text()
        for forbidden in ("secrets.","environment:","execute.py","checkout@","push:"):
            self.assertNotIn(forbidden,registration)
        workflow=(ROOT/"protected.yml").read_text()
        self.assertEqual(workflow.count("secrets."),1)
        self.assertIn("OPENAI_API_KEY: ${{ secrets.IQ06_OPENAI_API_KEY }}",workflow)
        self.assertNotIn("secrets.",workflow.split("  first:")[0])
        self.assertEqual(workflow.count("persist-credentials: false"),2)
        for text in ["contents: read","needs: prepare","environment: iq06-protected","github.event_name == 'workflow_dispatch'"]:
            self.assertIn(text,workflow)
        for line in workflow.splitlines():
            if "uses:" in line:
                self.assertRegex(line,r"@[0-9a-f]{40}$")


if __name__=="__main__":
    os.umask(0o077)
    if len(sys.argv)==1:
        main()
    # Separate synthetic artifact round trip on the same disposable runner.
    path=Path(os.environ["RUNNER_TEMP"])/"synthetic-seal"
    marker=b"IQ06 synthetic retention test - no campaign output"
    if sys.argv[1]=="seal":
        path.mkdir(mode=0o700)
        cert=certs(path)
        from gate import encrypt
        sealed=encrypt(marker,cert)
        (path/"probe.cms").write_bytes(sealed)
        (path/"digest").write_text(sha256(sealed).hexdigest())
    elif sys.argv[1]=="verify":
        data=verified(path/"restored/probe.cms",(path/"digest").read_text())
        if decrypt(path,data)!=marker:
            raise ValueError("synthetic artifact mismatch")
        print("Synthetic artifact digest, download and decryption passed")
    elif sys.argv[1]=="cleanup":
        for name in ["test.key","recipient.pem","test.pem","digest","probe.cms","restored/probe.cms"]:
            (path/name).unlink(missing_ok=True)
        if (path/"test.key").exists():
            raise ValueError("key cleanup")
    else:
        raise ValueError("unknown mode")
