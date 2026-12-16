"""Broker the original CLI. Only this parent can access a live credential."""
import base64
from decimal import Decimal
import http.client
import json
import os
from pathlib import Path
import time
import signal
import ssl
import subprocess
import sys
from tempfile import TemporaryDirectory

sys.path.insert(0,str(Path(__file__).resolve().parent))
from gate import CLEAN, LOCK, REPO, ROOT, TARGET, encrypt, policy, prepare, recipient, require, sha256

HOST="api.openai.com"
GET="/v1/models/"+LOCK["model"]
POST="/v1/responses"


def timeout(*_):
    raise TimeoutError()


def exchange(method,path,body,key):
    seconds=10 if method=="GET" else 120
    signal.signal(signal.SIGALRM,timeout)
    signal.alarm(seconds)
    try:
        conn=http.client.HTTPSConnection(HOST,timeout=seconds,context=ssl.create_default_context())
        try:
            conn.request(method,path,body=body,headers={"Authorization":"Bearer "+key,"Content-Type":"application/json"})
            response=conn.getresponse()
            limit=65536 if method=="GET" else 262144
            data=response.read(limit+1)
            ident=response.getheader("x-request-id")
            require(key.encode() not in data and key not in (ident or ""))
            if method=="GET":
                require(len(data)<=limit)
            headers={name:response.getheader(name) for name in
                     ("content-type","date","openai-processing-ms","retry-after")}
            require(all(key not in (v or "") for v in headers.values()))
            return response.status,ident,data,headers
        finally:
            conn.close()
    finally:
        signal.alarm(0)


def capture(out, name, body, **details):
    # A byte-preserving record within the existing 0700 evidence directory.
    with (out/name).open("x") as f:
        json.dump(dict(details,bodyBase64=base64.b64encode(body).decode(),
                       size=len(body),sha256=sha256(body).hexdigest()),f)
        f.flush()
        os.fsync(f.fileno())


def command(folder,args,method,expected,send,out,checkpoint):
    # One CLI invocation, one permitted message. Pipe EOF closes the transport.
    env=dict(CLEAN,CANDIDATE=os.environ.get("GITHUB_SHA","0"*40),OPENAI_API_KEY="iq06-placeholder-no-authority")
    with subprocess.Popen(["node","--import",ROOT/"bridge.mjs",folder/"runner.mjs",*args],
            env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL) as child:
        try:
            signal.signal(signal.SIGALRM,timeout)
            signal.alarm(30)
            try:
                packet=json.loads(child.stdout.readline(65536))
            finally:
                signal.alarm(0)
            path=GET if method=="GET" else POST
            require(packet["method"]==method and packet["url"]=="https://"+HOST+path)
            body=packet["body"]
            require(body is None if method=="GET" else body.encode()==expected)
            try:
                wire=None if body is None else body.encode()
                if method=="POST":
                    capture(out,"request.json",wire,model=LOCK["model"])
                    checkpoint()
                start=time.monotonic_ns()
                status,ident,data,headers=send(method,path,wire)
                elapsed=(time.monotonic_ns()-start)/1e6
                if method=="POST":
                    safe={k:v for k,v in headers.items() if v and k in
                          ("content-type","date","openai-processing-ms","retry-after")}
                    capture(out,"response.json",data,httpStatus=status,requestId=ident,
                            latencyMs=elapsed,headers=safe,overLimit=len(data)>262144,
                            capture="bounded-prefix" if len(data)>262144 else "complete")
                    checkpoint()  # Seal before handing even an error body to Node.
                if method=="GET":
                    model=json.loads(data)
                    require(status==200 and model["id"]==LOCK["model"] and model["object"]=="model")
                reply=dict(status=status,id=ident,data=base64.b64encode(data).decode())
            except Exception:
                reply={"error":True}
            child.communicate(json.dumps(reply).encode(),timeout=30)
            require(child.returncode==0 and not reply.get("error"))
        finally:
            if child.poll() is None:
                child.kill()


def one(folder,expected,out,auth,send,checkpoint):
    out.mkdir(mode=0o700,exist_ok=False)
    cfg=json.loads((folder/"config.proposed.json").read_bytes())
    cfg.update(authorized=True,authorizationId=auth,acceptAliasWithoutSnapshot=True,
               acceptRegistryOrderOnlyDifferences=True)
    require(cfg["requestedModelId"]==LOCK["model"] and cfg["allowedReturnedModelIds"]==[LOCK["model"]])
    require(cfg["providerTimeoutMs"]==120000 and cfg["estimatedSpendCheckpointUsd"]==25)
    config=out/"config.json"
    config.write_text(json.dumps(cfg))
    preflight=out/"preflight.json"
    command(folder,["--preflight","--config",config,"--out",preflight],"GET",expected,send,out,checkpoint)
    command(folder,["--execute","--repo",REPO,"--config",config,"--preflight",preflight,
                    "--out",out],"POST",expected,send,out,checkpoint)
    records=json.loads((out/"records.json").read_bytes())
    require(len(records)==1)
    record=records[0]
    require(record["generationId"]==TARGET and record["requestDigest"]==LOCK["request_sha256"])
    require(record["providerResponseId"] and record["providerRequestId"])
    require(record["httpStatus"]==200 and record["usageKnown"] and not record["failure"])
    require(record["validationStatus"]=="passed_mechanical" and record["actualModelId"]==LOCK["model"])
    require(Decimal(str(record["estimatedUsd"]))<Decimal(LOCK["checkpoint_usd"]))
    return record


def retain(out,cert,dest,metadata,key,replace=False):
    files={str(p.relative_to(out)):p.read_text() for p in out.rglob("*") if p.is_file()}
    data=json.dumps(dict(metadata=metadata,files=files),ensure_ascii=False).encode()
    require(key.encode() not in data)
    sealed=encrypt(data,cert)
    target=dest.with_suffix(".pending") if replace else dest
    with target.open("xb") as stream:
        stream.write(sealed)
        stream.flush()
        os.fsync(stream.fileno())
    if replace:
        os.replace(target,dest)
    print("Encrypted receipt SHA256",sha256(sealed).hexdigest())


def main():
    signal.signal(signal.SIGTERM,timeout)
    os.umask(0o077)
    policy(os.environ)
    verify_release(os.environ)
    key=os.environ.pop("OPENAI_API_KEY")
    run(key)


def verify_release(env):
    from gate import verified
    verified(ROOT/"SOURCES.sha256",env["APPROVED_MANIFEST"])
    require(subprocess.check_output(["git","rev-parse","HEAD^{tree}"],cwd=REPO,env=CLEAN,text=True).strip()==env["APPROVED_TREE"])
    verified(REPO/".github/workflows/iq06-rc3.yml",env["APPROVED_WORKFLOW"])
    verified(ROOT/"protected.yml",env["APPROVED_WORKFLOW"])
    from package import archive
    require(sha256(archive()).hexdigest()==env["APPROVED_PACKAGE"])
    require(subprocess.check_output(["git","rev-parse","HEAD"],cwd=REPO,env=CLEAN,text=True).strip()==env["GITHUB_SHA"])


def reserve(temp):
    (temp/"iq06-first.lock").touch(exist_ok=False)


def run(key):
    require(key and key.isascii() and not any(c.isspace() for c in key))
    temp=Path(os.environ["RUNNER_TEMP"])
    dest=temp/"IQ06-QF01-1.cms"
    with TemporaryDirectory(dir=temp) as work:
        tmp=Path(work)
        cert=recipient(tmp,os.environ)
        folder,expected=prepare(tmp)
        require(not dest.exists())
        # A reserved run is consumed even on a timeout, cancellation or missing artifact.
        reserve(temp)
        out=tmp/"evidence"
        meta=dict(revision=os.environ["GITHUB_SHA"],run=os.environ["GITHUB_RUN_ID"],
                  workflow=os.environ["APPROVED_WORKFLOW"],package=os.environ["APPROVED_PACKAGE"],
                  tree=os.environ["APPROVED_TREE"],manifest=os.environ["APPROVED_MANIFEST"],
                  authorizationId=os.environ["AUTHORIZATION_ID"],runNumber=os.environ["APPROVED_RUN"],
                  budget=os.environ["APPROVED_BUDGET"],priorOutcome=os.environ["PRIOR_OUTCOME"],
                  attempt=1,owner=os.environ["GITHUB_ACTOR"],assignment=TARGET,policy=LOCK,recipient=os.environ["RECIPIENT_SHA"],state="uncertain")
        sealed=False
        def checkpoint():
            nonlocal sealed
            retain(out,cert,dest,meta,key,replace=sealed)
            sealed=True
        try:
            one(folder,expected,out,os.environ["AUTHORIZATION_ID"],lambda m,p,b:exchange(m,p,b,key),checkpoint)
            meta["state"]="first-review-required"
        finally:
            checkpoint()


if __name__=="__main__":
    try:
        main()
    except Exception:
        sys.exit("IQ-06 stopped. Reconcile evidence and spend. Never retry.")
