# S30 — Small-pilot file recovery

User authorized feasible production preparation. Scope: an operator-only CLI,
seven recovery tests and a storage runbook. No schema, public API or UI changes.
Plan: authenticated encrypted archive → verify manifest/checksums → restore to
new private staging directory → prove local volume persistence → run checks.

`backend/storage_backup.py` supports generate-key/create/verify/restore. The key
and archive are exclusive, private writes. Keys cannot reside inside the source.
Archive filenames and contents are encrypted. Wrong keys, tampering, checksum
mismatch, traversal, symlinks, overflow and overwrite fail closed before restore.
Limits: 64 MiB plaintext and 10,000 files, in-memory, paused writes/operator-owned
filesystem only. Empty directories/metadata are not preserved.

The seven tests cover privacy/roundtrip, key/tamper failures, authenticated
traversal, source symlinks/existing targets, source-key/size limits, mismatched
manifest hashes, and public-key/existing-archive refusal. A synthetic CLI smoke
also generated, created, verified and restored an archive. Two independent UID999
containers preserved/read a synthetic file on a temporary named Docker volume;
the test volume was removed afterward. The S29 runtime image build succeeded;
the S30 CLI itself was tested in the host virtual environment. Temporary
build cache was cleared after disk exhaustion; interrupted checks were rerun.

`docs/STORAGE_RECOVERY.md` explains maintenance windows, separate key custody,
off-host retrieval, privacy retention and coordinated staging database/file tests.
S3 remains unimplemented/fail-closed. No PostgreSQL backup, production volume,
off-site retention or real recovery was established. These remain release gates.
No push, deployment, external message or purchase was performed.

Validation: final serial backend suite **537 passed, 0 failed** (two dependency
deprecation warnings). The unchanged frontend was validated in S29: 147 unit and
188 browser passes, 3 conditional inventory skips; lint/build/design/SEO passed.
Alembic has one head, 023; upgrade and inventory generation passed. OpenAPI copies
match, workflow validation and diff checks passed. No routes changed in S30.
