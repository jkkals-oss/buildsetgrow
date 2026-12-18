# IQ-06 RC3 native execution package • frozen

Source commit 1375abc15877b32ff72dcdc86d8ffa79d7fb4083, tree 47feb86ee47a070fb5284825f3fad0e18a43c74e. Its parent 5a14926f921af74db932f584e69f62018b5b48bc has the same tree as cf9cead2d655e86c3b8ec111f91b120a6979bcc1. The IQ-06 preparation directory matches e6f2bc99518371b9d53757c3752b06f723762434 byte for byte. The frontend src and docs/bsg-07 match 11f9e494a37265f4cec4a16f952d2c724dc91620. The original backend execution log matches 31301af555c86509bff7f6f82d6fc0c0af0313ff. Only iq06 changed in the source commit.

## Reproduce

From this directory verify the ZIP with `sha256sum -c IQ06-RC3.zip.sha256`. Extract it into an empty directory. From the extracted root run `bash iq06/reproduce.sh` without credentials. Compare the emitted prepare.json and scores.json with [native preparation](evidence/prepare.json) and [evaluator evidence](evidence/scores.json). Compare the regenerated ZIP with the published ZIP using cmp. See [operator notes](../iq06/README.md) for dependencies and holds. SHA256SUMS uses paths relative to repository root.

The [clean extraction log](evidence/native.log) records 114 verified source entries, six construction regressions, seven runner helpers, 67 mechanical checks, 12 preparation checks, 48 normalized comparisons, 62 synthetic evaluator checks and 11 broker tests. These overlap. The re-created ZIP and both JSON reports matched byte for byte. The ephemeral encrypted test marker digest varies. YAML was parsed locally. No hosted runner or provider was used. Timeout tests use mock failures and inspect alarm and socket settings. No full-duration provider latency measurement was made.

## Decision boundary

The 46 scenarios and 68 assignments are frozen. No generation, spend, registration, dispatch, deployment or production change was authorized or performed. No semantic adjudications were issued. Each generation would require ten historical and four commercial decisions with a rationale and resolvable evidence for each. An incomplete campaign cannot qualify. The only future broker operation is QF-01#1, under a new exact owner authorization. A failed or uncertain outcome consumes that attempt. External custody, authorization ledger, environment isolation and billing reconciliation remain unverified.

The integrated tree incorporates the report snapshot correction. No separate Thread 1 architectural sign-off was established. Preserve the unwired verified-client identity, initial synthetic timing failure, actual Edge packaging, PostgREST and target PostgreSQL compatibility as open qualification dependencies. Thread 4 retains independent reproduction and qualification.
