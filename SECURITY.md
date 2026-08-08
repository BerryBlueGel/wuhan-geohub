# Security policy

## Secrets

Never commit any of the following:

- `.env`, `.env.local`, or other local environment files
- Tianditu or other map-service API keys
- database, Supabase, Railway, Render, Vercel, or GeoServer credentials
- database dumps containing non-public data
- logs, browser profiles, session cookies, or access tokens

Use `.env.example` only as a template. Store production values in the deployment platform's encrypted environment-variable settings. Browser-side map keys are visible to end users by design; restrict them by allowed domain and rotate them if exposed outside the intended scope.

## Before publishing

Run a staged-file secret scan and inspect `git status`. Confirm that only source, documentation, public OSM-derived data, and intended screenshots are tracked. If a secret was committed at any point, removing the latest file is not enough: rotate the credential and purge it from Git history before publishing.

## Reporting

Please report a vulnerability privately to the repository owner before opening a public issue containing exploit details or credentials.
