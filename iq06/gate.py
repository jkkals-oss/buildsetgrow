"""Reproduce the transferred CLI offline. All subprocesses use a minimal environment."""
import base64
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import subprocess
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent
LOCK = json.loads((ROOT/'approval.json').read_bytes())
TARGET = "QF-01#1"
CLEAN = {"PATH":os.environ["PATH"],"LANG":"C.UTF-8"}
ARCHIVE = 'qualification/iq-06/preparation/IQ-06-RC1-execution-package.zip'
TRANSFER = '430bde4fdd1576fc7ba5e006765687a169270a26'


def require(ok):
    if not ok:
        raise ValueError("IQ-06 gate closed")


def verified(path, digest):
    require(re.fullmatch("[0-9a-f]{64}", digest))
    require(path.is_file() and not path.is_symlink())
    data = path.read_bytes()
    require(sha256(data).hexdigest() == digest)
    return data


def policy(env):
    require(env["GITHUB_RUN_ATTEMPT"]=="1" and env["GITHUB_EVENT_NAME"]=="workflow_dispatch")
    require(env["GITHUB_ACTOR"]==env["GITHUB_TRIGGERING_ACTOR"]=="jkkals-oss")
    require(env["GITHUB_RUN_ID"]==env["APPROVED_RUN_ID"] and re.fullmatch("[1-9][0-9]*",env["APPROVED_RUN_ID"]))
    require(env["GITHUB_WORKFLOW_SHA"]==env["GITHUB_SHA"])
    require(env["GITHUB_WORKFLOW_REF"]=="jkkals-oss/buildsetgrow/.github/workflows/iq06-rc3.yml@"+env["GITHUB_REF"])
    require(env["GITHUB_REPOSITORY"]=="jkkals-oss/buildsetgrow")
    require(env["GITHUB_REF"]=="refs/heads/qualification/iq06-rc3")
    require(env["GITHUB_SHA"]==env["APPROVED_SHA"] and re.fullmatch("[a-f0-9]{40}",env["GITHUB_SHA"]))
    require(env["GITHUB_RUN_NUMBER"]==env["APPROVED_RUN"] and re.fullmatch("[1-9][0-9]*",env["APPROVED_RUN"]))
    require(env["ACTIVATION"]=="APPROVE-QF-01-ONLY" and env["OPERATION"]==TARGET)
    require(env["OBSERVED_USD"]==LOCK["observed_usd"]=="0" and LOCK["checkpoint_usd"]=="25")
    require(LOCK["assignment"]==TARGET and LOCK["model"]=="gpt-6.3-astra")
    require(env["APPROVED_REQUEST"]==LOCK["request_sha256"])
    require(env["APPROVED_BUDGET"]==LOCK["checkpoint_usd"])
    require(env["PRIOR_OUTCOME"]=="NO_PRIOR_DISPATCH")
    require(re.fullmatch("[a-f0-9]{40}",env["APPROVED_TREE"]))
    require(re.fullmatch("[a-f0-9]{64}",env["APPROVED_MANIFEST"]))
    require(env["AUTHORIZATION_ID"]!="synthetic")
    require(re.fullmatch("[A-Za-z0-9._-]{1,120}",env["AUTHORIZATION_ID"]))


def encrypt(data,cert):
    result=subprocess.run(["/usr/bin/openssl","cms","-encrypt","-binary","-aes-256-gcm",
        "-outform","DER",str(cert)],input=data,capture_output=True,check=True,env={},timeout=10)
    require(len(result.stdout)>len(data))
    return result.stdout


def recipient(tmp,env):
    cert=tmp/'recipient.pem'
    cert.write_bytes(base64.b64decode(env["RECIPIENT_B64"],validate=True))
    content=verified(cert,env["RECIPIENT_SHA"])
    require(content.count(b"BEGIN CERTIFICATE")==1 and b"PRIVATE KEY" not in content)
    subprocess.run(["openssl","x509","-checkend","604800","-noout","-in",cert],
                   env=CLEAN,capture_output=True,check=True)
    encrypt(b"IQ06 readiness",cert)
    return cert


def prepare(tmp):
    path=REPO/ARCHIVE
    raw=verified(path,LOCK["archive_sha256"])
    require(len(raw)==15413)
    blob="25c49dbeef949616730a1535ad234fe03ab6324e"
    require(subprocess.check_output(["git","hash-object",path],env=CLEAN).decode().strip()==blob)
    folder=tmp/"iq06_execution"
    with ZipFile(path) as z:
        names={"bindings.json","README.md","preparation-evidence.json","SHA256SUMS","runner.mjs","config.proposed.json"}
        require(sorted(z.namelist())==sorted(["iq06_execution/"]+["iq06_execution/"+n for n in names]))
        z.extractall(tmp)
    subprocess.run(["sha256sum","--strict","-c","SHA256SUMS"],cwd=folder,env=CLEAN,check=True,stdout=subprocess.PIPE)
    subprocess.run(["sha256sum","--strict","-c","iq06/SOURCES.sha256"],cwd=REPO,env=CLEAN,check=True,stdout=subprocess.PIPE)
    for cli in (folder,ROOT):
        require(b"7/7" in subprocess.check_output(["node",cli/"runner.mjs","--self-test"],env=CLEAN,timeout=30))
    subprocess.run(["node",ROOT/"runner.mjs","--prepare","--repo",REPO,"--out",tmp/"prepare.json"],env=CLEAN,check=True,timeout=60)
    return ROOT,verified(REPO/"qualification/bsg-07/iq06-executable/first-request.json",LOCK["request_sha256"])
