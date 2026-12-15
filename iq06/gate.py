"""Read-only campaign gate. No package code runs in the credential step."""
from decimal import Decimal
from hashlib import sha256
from pathlib import Path
import json
import os
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
LIMIT = Decimal("25")
TARGET = "QF-01#1"


def require(ok):
    if not ok:
        raise ValueError("IQ-06 gate closed")


def verified(path, digest):
    require(isinstance(digest, str) and re.fullmatch("[0-9a-f]{64}", digest))
    require(path.is_file() and not path.is_symlink())
    data = path.read_bytes()
    require(sha256(data).hexdigest() == digest)
    return data


def policy(lock, env):
    require(lock["enabled"] is True and env["GITHUB_RUN_ATTEMPT"] == "1")
    require(env["GITHUB_EVENT_NAME"] == "workflow_dispatch")
    require(env["GITHUB_REPOSITORY"] == "jkkals-oss/buildsetgrow")
    require(env["GITHUB_REF"] == "refs/heads/preparation/iq-06-hosted")
    require(env["GITHUB_SHA"] == env["APPROVED_SHA"] and
            re.fullmatch("[a-f0-9]{40}", env["GITHUB_SHA"]))
    require(type(lock["run_number"]) is int and str(lock["run_number"]) == env["GITHUB_RUN_NUMBER"])
    require(re.fullmatch("[a-z0-9._-]{1,100}", lock["model"]))
    for k in ("observed_usd", "maximum_call_usd", "input_usd_per_million", "output_usd_per_million"):
        value = Decimal(lock[k])
        require(value.is_finite() and (value >= 0 if k == "observed_usd" else value > 0))
    require(Decimal(lock["observed_usd"]) + Decimal(lock["maximum_call_usd"]) < LIMIT)


def encrypt(data, cert):
    # No inherited environment or plaintext files. Only a public recipient certificate.
    result = subprocess.run(
        ["/usr/bin/openssl", "cms", "-encrypt", "-binary", "-aes-256-gcm",
         "-outform", "DER", str(cert)], input=data, capture_output=True,
        check=True, env={}, timeout=10)
    require(len(result.stdout) > len(data))
    return result.stdout


def gate():
    lock = json.loads((ROOT / "approval.json").read_bytes())
    policy(lock, os.environ)
    verified(ROOT / "executable.archive", lock["archive_sha256"])
    cert = ROOT / "recipient.pem"
    verified(cert, lock["recipient_sha256"])
    encrypt(b"IQ06 synthetic readiness probe", cert)
    body = verified(ROOT / "QF-01-1.json", lock["request_sha256"])
    request = json.loads(body)
    require(request["model"] == lock["model"] and request["store"] is False)
    require(type(request["max_output_tokens"]) is int and 0 < request["max_output_tokens"] <= 8192)
    require(request["text"]["format"]["strict"] is True)
    require(set(request) == {"model","instructions","input","store","reasoning","max_output_tokens","text"})
    return lock, cert, body


def original_offline_adapter():
    # Intentionally not guessed. Bind Thread 2's audited CLI and compare its
    # single prepared request byte-for-byte before allowing this job to pass.
    raise RuntimeError("Missing original archive adapter")


if __name__ == "__main__":
    try:
        gate()
        original_offline_adapter()
    except Exception:
        sys.exit("HOLD. Original package, exact approval or evidence readiness unverified.")
