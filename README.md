# Deploy Doctor: React/Vite/Node cutover proof

A dependency-free proof of a focused React/Vite/Node production-cutover
diagnostic. It catches configuration failures that often leave an otherwise
finished application working locally but broken on its target host.

The proof scans six failure classes:

1. required environment names missing from the documented contract;
2. credential-like values committed in deployable `.env` files;
3. missing build output;
4. a start command whose Node entry point does not exist;
5. a missing SPA fallback rewrite;
6. wildcard CORS or a missing health endpoint.

The repository contains a deliberately broken fixture and a corrected fixture.
No hosting account, production credential, DNS record, database, or external
service is used.

## Need one cutover blocker diagnosed?

[Open a public, sanitized fit check](https://github.com/JosephMeeko1123/deploy-doctor/issues/new?template=fit-check.yml).
Share only a public URL, expected versus actual behavior, and a sanitized error.
Never post credentials, customer data, private logs, or repository access in an
issue. A fit check does not create a contract, payment, or automatic checkout.

The fixed-scope service is **$149 only after fit is confirmed**: one repository,
one reproducible deployment blocker, the smallest safe patch, regression
evidence where supported, and concise rollback/handover notes. Live-data
migrations, account creation, DNS transfer, store review, compromised systems,
and undefined full deployments are excluded.

## Run

```bash
npm test
npm run scan:broken
npm run scan:fixed
```

`scan:broken` exits non-zero and reports the expected deployment blockers.
`scan:fixed` exits zero. For machine-readable output:

```bash
node bin/deploy-doctor.mjs fixtures/fixed --json
```

See [SAMPLE_CUTOVER_REPORT.md](./SAMPLE_CUTOVER_REPORT.md) for the concise
buyer-facing handoff represented by these fixtures.

## Honest limits

This scanner validates an explicit local deployment contract in `deploy.json`.
It is proof of a diagnostic method, not a security audit, compliance review, or
claim that a real host was tested. A real rescue would pair these checks with
the buyer's documented target host and an approved, no-charge smoke test.
