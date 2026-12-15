"""Fixed-destination, one-generation broker. No SDK, redirects or retries."""
import http.client
import json
import os
from decimal import Decimal
from hashlib import sha256
from pathlib import Path
import ssl
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gate import LIMIT, TARGET, encrypt, gate, require


def exchange(method, path, body, key):
    conn = http.client.HTTPSConnection("api.openai.com", timeout=60,
                                      context=ssl.create_default_context())
    try:
        conn.request(method, path, body=body, headers={
            "Authorization": "Bearer " + key, "Content-Type": "application/json"})
        response = conn.getresponse()
        require(response.status == 200)
        data = response.read(262145)
        require(len(data) <= 262144 and key.encode() not in data)
        return data
    finally:
        conn.close()


def one(lock, body, send, retain):
    model = lock["model"]
    preflight = json.loads(send("GET", "/v1/models/" + model, None))
    require(preflight.get("id") == model and preflight.get("object") == "model")
    record = dict(assignment=TARGET, model=model, archive=lock["archive_sha256"],
                  request_sha256=sha256(body).hexdigest(), observed_before=lock["observed_usd"],
                  state="uncertain", checkpoint_usd="25")
    try:
        raw = send("POST", "/v1/responses", body)
        # Preserve exact UTF-8 for subsequent frozen validation, including rejected output.
        record["raw"] = raw.decode("utf8")
        result = json.loads(raw)
        usage = result["usage"]
        counts = [usage[k] for k in ("input_tokens", "output_tokens")]
        require(all(type(n) is int and n >= 0 for n in counts))
        # Reasoning is already included in output. No cached-input discount assumed.
        cost = sum(n * Decimal(lock[k]) for n,k in zip(counts,
            ("input_usd_per_million","output_usd_per_million"))) / 1000000
        total = Decimal(lock["observed_usd"]) + cost
        record.update(estimated_usd=str(cost), cumulative_estimate_usd=str(total))
        require(total < LIMIT and cost <= Decimal(lock["maximum_call_usd"]))
        require(result.get("status") == "completed" and result.get("model") == model)
        record["state"] = "pending independent validation"
    finally:
        retain(record)


def main():
    lock, cert, body = gate()
    key = os.environ.pop("OPENAI_API_KEY")
    require(key and key.isascii() and not any(c.isspace() for c in key))
    def retain(record):
        record.update(revision=os.environ["GITHUB_SHA"], run=os.environ["GITHUB_RUN_ID"])
        data = json.dumps(record,ensure_ascii=False).encode()
        require(key.encode() not in data)
        ciphertext = encrypt(data,cert)
        with open(Path(os.environ["RUNNER_TEMP"]) / "IQ06-QF01-1.cms","xb") as out:
            out.write(ciphertext)
    one(lock,body,lambda m,p,b: exchange(m,p,b,key),retain)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        sys.exit("IQ-06 stopped. Reconcile evidence and spend before any new authorization.")
