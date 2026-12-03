# Internet 4 ALL — verified December 3 release

The exact deployment-only source is stored as ordered ZIP parts in `.release-transfer/` and independently checksum-verified by the build script. The existing Netlify project builds this archive in-place. Original production history remains preserved on `i4a-production-backup-2026-12-03`. This packaging avoids the GitHub Actions account billing lock.

Run `bash .release-transfer/build.sh` from the repository root to build a noindex local preview. Netlify production enables the approved publication ledger through `netlify.toml`.
