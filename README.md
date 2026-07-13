# Deploy Doctor proof fixture

A dependency-free, local proof artifact for a focused React/Vite/Node
production cutover review. It scans six failure classes that repeatedly block
otherwise-finished applications:

1. required environment names missing from the documented contract;
2. credential-like values committed in deployable `.env` files;
3. missing build output;
4. a start command whose Node entry point does not exist;
5. a missing SPA fallback rewrite;
6. wildcard CORS or a missing health endpoint.

The repository contains a deliberately broken fixture and a corrected fixture.
No hosting account, production credential, DNS record, database, or external
service is used.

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

## Limits

This scanner validates an explicit local deployment contract in `deploy.json`.
It is proof of a diagnostic method, not a security audit, compliance review, or
claim that a real host was tested. A real rescue would pair these checks with
the buyer's documented target host and an approved, no-charge smoke test.
