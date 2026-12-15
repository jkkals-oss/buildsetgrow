"""Only synthetic inputs. Never call the network or inspect runner secrets."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import subprocess
import sys
from unittest import TestCase, main

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gate import ROOT, encrypt, policy, verified, sha256
from execute import one

campaign = dict(enabled=True, run_number=7, model="offline-fixture", observed_usd="0",
                maximum_call_usd="1", input_usd_per_million="1", output_usd_per_million="2",
                archive_sha256="b"*64)
env = dict(GITHUB_RUN_ATTEMPT="1", GITHUB_EVENT_NAME="workflow_dispatch",
           GITHUB_REPOSITORY="jkkals-oss/buildsetgrow",
           GITHUB_REF="refs/heads/preparation/iq-06-hosted",
           GITHUB_SHA="a"*40, APPROVED_SHA="a"*40, GITHUB_RUN_NUMBER="7")
model = dict(id=campaign["model"], object="model")
response = dict(status="completed",model=campaign["model"],
                usage=dict(input_tokens=10,output_tokens=20,
                           output_tokens_details=dict(reasoning_tokens=8)))


class Checks(TestCase):
    def test_guard(self):
        policy(campaign,env)
        for change in [dict(enabled=False),dict(run_number=8),dict(observed_usd="24"),
                       dict(observed_usd="25"),dict(output_usd_per_million="0")]:
            with self.assertRaises(ValueError):
                policy({**campaign,**change},env)
        for k in env:
            with self.assertRaises(ValueError):
                policy(campaign,{**env,k:"wrong"})
        with self.assertRaises(ValueError):
            policy(json.loads((ROOT/"approval.json").read_text()),env)

    def test_integrity(self):
        with TemporaryDirectory() as tmp:
            path=Path(tmp)/"archive"
            path.write_bytes(b"synthetic")
            digest=sha256(b"synthetic").hexdigest()
            self.assertEqual(verified(path,digest),b"synthetic")
            path.write_bytes(b"changed")
            with self.assertRaises(ValueError):
                verified(path,digest)

    def dispatch(self,preflight=model,generation=response,lock=campaign):
        self.calls=[]
        self.evidence=[]
        def send(method,path,body):
            self.calls.append((method,path,body))
            item=preflight if method=="GET" else generation
            if isinstance(item,Exception):
                raise item
            return json.dumps(item).encode()
        one(lock,b"synthetic",send,self.evidence.append)

    def test_preflight(self):
        for failure in (dict(id="wrong"),TimeoutError()):
            with self.assertRaises((ValueError,TimeoutError)):
                self.dispatch(preflight=failure)
            self.assertEqual(len(self.calls),1)
            self.assertFalse(self.evidence)

    def test_one(self):
        self.dispatch()
        self.assertEqual(self.calls,[("GET","/v1/models/offline-fixture",None),
                                     ("POST","/v1/responses",b"synthetic")])
        self.assertEqual(len(self.evidence),1)
        self.assertEqual(self.evidence[0]["assignment"],"QF-01#1")
        self.assertEqual(self.evidence[0]["estimated_usd"],"0.00005")

    def test_no_retry(self):
        for failure in (TimeoutError(),{},dict(response,status="incomplete"),
                        dict(response,usage=dict(input_tokens=25000000,output_tokens=1))):
            with self.assertRaises((ValueError,KeyError,TimeoutError)):
                self.dispatch(generation=failure)
            self.assertEqual(len(self.calls),2)
            self.assertEqual(self.evidence[0]["state"],"uncertain")

    def test_sealed_round_trip(self):
        with TemporaryDirectory() as tmp:
            cert=Path(tmp)/"test.pem"
            private=Path(tmp)/"test.key"
            subprocess.run(["openssl","req","-x509","-newkey","rsa:3072","-nodes",
                "-subj","/CN=offline.invalid","-days","1","-keyout",private,"-out",cert],
                capture_output=True,check=True)
            sample=b"SYNTHETIC CAMPAIGN EVIDENCE ONLY"
            sealed=encrypt(sample,cert)
            self.assertNotIn(sample,sealed)
            def decrypt(data):
                return subprocess.run(["openssl","cms","-decrypt","-binary","-inform","DER",
                    "-recip",cert,"-inkey",private],input=data,capture_output=True,check=True).stdout
            self.assertEqual(decrypt(sealed),sample)
            with self.assertRaises(subprocess.CalledProcessError):
                decrypt(sealed[:-1]+bytes([sealed[-1]^1]))

    def test_scope(self):
        workflow=(ROOT.parent/".github/workflows/iq06-hosted.yml").read_text()
        self.assertEqual(workflow.count("secrets."),1)
        self.assertEqual(workflow.count("OPENAI_API_KEY: ${{ secrets.IQ06_OPENAI_API_KEY }}"),1)
        self.assertNotIn("secrets.",workflow.split("  first:")[0])
        self.assertEqual(workflow.count("persist-credentials: false"),4)
        self.assertNotIn("write",workflow)
        self.assertIn("contents: read",workflow)
        self.assertIn("needs: prepare",workflow)
        self.assertIn("environment: iq06-protected",workflow)
        self.assertNotIn("workflow_call:",workflow)
        for line in workflow.splitlines():
            if "uses:" in line:
                self.assertRegex(line,r"@[0-9a-f]{40}$")


if __name__=="__main__":
    main()
