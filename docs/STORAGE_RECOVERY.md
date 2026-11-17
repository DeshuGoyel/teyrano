# Local-volume file recovery (small pilot)

Supported path: self-hosted backend with `STORAGE_BACKEND=local` and the named
`app_storage` volume in `docker-compose.prod.yml`. S3/R2 transport remains
unimplemented and fails closed. Ephemeral serverless/container disk cannot hold
production evidence. Do not deploy uploads there without a supported persistent mount.

`backend/storage_backup.py` is an operator CLI for encrypted **file** backups.
It does not back up database rows, schedule jobs, copy archives off-host, provision
storage, or establish production readiness. PostgreSQL and file restores must be
coordinated to avoid missing document/photo references. Managed database backup,
point-in-time recovery and an actual restore rehearsal remain separate launch gates.

## Prepare and rehearse

1. Choose a maintenance window; stop upload/delete/retention workers and API writes.
   Use a trusted filesystem snapshot if writes cannot be paused. Keep storage root
   and its parents under operator control; do not run alongside untrusted writers.
2. In a private operator directory outside the storage tree, create the key once:

   ```sh
   python storage_backup.py generate-key --key-file /PRIVATE-OPERATOR-DIR/storage.key
   ```

   The key is created with mode 0600 and never printed. Store its recoverable copy
   in a separate secret manager, not beside the archive, in Git or in a container
   image. Lost keys prevent recovery. Never include the key in the source tree.
3. With the storage volume mounted and the same Python dependencies installed:

   ```sh
   python storage_backup.py create --key-file /PRIVATE-OPERATOR-DIR/storage.key --source /MOUNTED-STORAGE --backup /PRIVATE-BACKUP-DIR/storage.encrypted
   python storage_backup.py verify --key-file /PRIVATE-OPERATOR-DIR/storage.key --backup /PRIVATE-BACKUP-DIR/storage.encrypted
   python storage_backup.py restore --key-file /PRIVATE-OPERATOR-DIR/storage.key --backup /PRIVATE-BACKUP-DIR/storage.encrypted --destination /PRIVATE-RESTORE-PARENT/new-staging
   ```

   Parent directories must exist. Paths are placeholders, never passwords. A
   restore destination must be new: the tool refuses in-place overwrite. Test
   authenticated document reads and public photo derivatives against a matching
   restored **staging** database. Do not point production at the staging directory
   until the coordinated recovery has been reviewed and access checks pass.
4. Copy the encrypted archive to operator-owned off-host storage; verify retrieval
   with the separately held key. Apply access controls, retention and deletion rules
   consistent with privacy requirements. Archive encryption does not make retention
   indefinite or remove personal-data obligations.
5. Record time, commit, dataset snapshot, archive checksum, test outcome and restore
   owner privately. Record actual production rehearsal under
   `LAUNCH_BACKUP_RESTORE_REFERENCE`; synthetic test results are not that evidence.

## Limits and guarantees

Authenticated encryption covers the manifest, filenames and bytes. Restore checks
every checksum and path before writing. Wrong keys, tampered data, traversal,
source symlinks, and existing destinations fail closed. Output contains counts or
an error type, not filenames, content or key material. Files restore with private
permissions; empty directories and original metadata are not preserved.

This in-memory CLI is deliberately bounded to **64 MiB total plaintext and 10,000
files**. It requires free disk/memory and an operator maintenance window. Larger
inventories need managed incremental/snapshot backup; do not raise limits as a
substitute for a suitable backup system. Fernet authentication protects integrity,
not freshness: retain a trusted backup inventory to select the intended snapshot.

Local evidence: synthetic encrypted round trips and failure tests; two separate
non-root containers read the same synthetic file through a named Docker volume.
These establish local tool behavior and restart persistence only. No production
volume, off-site retention or real customer/database recovery was tested.
