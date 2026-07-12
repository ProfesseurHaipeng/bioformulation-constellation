# Security policy

## Supported version

Security updates are applied to the latest tagged release.

## Report a vulnerability

Use GitHub private vulnerability reporting for this repository. Do not open a public issue for a suspected vulnerability, leaked secret, or private R&D data.

## Runtime boundary

The published application is a static, offline-capable bundle with no backend, authentication, analytics, user-data upload, browser persistence, or runtime network request. It does not ask for API keys.

Do not paste or commit real formulas, trade secrets, credentials, personal data, regulated records, unpublished results, or proprietary evidence. Public issue and pull-request content is not a confidential disclosure channel.

## Supply chain

CI installs exact versions from `package-lock.json`, runs type checks and tests, validates the knowledge catalog, scans the public scope, and builds the site. Dependabot and GitHub code scanning are enabled at the repository level.
