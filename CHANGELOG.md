# Changelog

All notable changes to Lostory. Versions follow [semantic versioning](https://semver.org/). The 3.0.0 tag has not been created; it needs Bhavya's approval once the planned scope in [docs/product-audit.md](docs/product-audit.md) is delivered.

## Unreleased

### Added

- Saved reports: bookmark a public report from a card or its detail page, review the list under **Saved**, and remove bookmarks of reports that were closed or deleted since.
- Saved searches: keep the current search, type, category, colour and city filters under a name and run them again from **Saved → Saved searches**. Up to 20 per account.
- API: `/api/saved/reports` and `/api/saved/searches` ([reference](docs/api-reference.md#saved-reports-and-searches-)). New collections `savedreports` and `savedsearches`, both created by Mongoose indexes on startup. No existing data is changed, so no migration is needed.
- `docs/product-audit.md`: baseline measurements, findings by severity, and the roadmap for the rest of the 3.0 scope.

### Changed

- Deleting a report now also deletes its bookmarks in the same transaction.
