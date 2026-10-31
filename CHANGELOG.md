# Changelog

All notable changes to Teyrano, newest first. Format follows Keep a Changelog;
this project uses Conventional Commits.

## Unreleased

### Added
- Project rule and architecture docs: `AGENTS.md`, `docs/ARCHITECTURE.md`,
  `docs/DESIGN.md`, `docs/AUTHZ.md`, `docs/DECISIONS.md`, `docs/BACKLOG.md`,
  `CHANGELOG.md` (kickoff K2). Backlog maps the Qoder×Qwen prompt-pack slices
  S00–S27 onto the actual FastAPI/SQLAlchemy stack with honest Exists/Partial/
  Missing/Blocked status.

### Changed
- Repo: removed the raw imported product bundle (`bundle_extracted/`, 12 files,
  incl. the go-to-market plan) from shipped sources and added it to `.gitignore`.

### Fixed (copy & guardrails, prior work)
- Shipped public pages stopped asserting capabilities the code does not have
  (escrow held, KYC, registry look-ups, "offer sent"/"deposit paid" toasts);
  unbuilt features are now worded "designed to …" with the missing piece named.
- `frontend/scripts/design_audit.py` now scans **every** shipped HTML page for
  capability claims and fixture labels; dead duplicate root HTML files removed.
- Stopped shipping the go-to-market founder docs on the public surface.

## Historical reference (recent commits)
- `c6fd877` chore(repo): remove raw imported product bundle from shipped sources
- `2b6fe06` chore(public): stop shipping the go-to-market founder docs
- `40693ab` fix(audit): public-site guard scans every shipped page; drop dead dupes
- `1f29f23` fix(copy): shipped pages stop asserting capabilities the code lacks
