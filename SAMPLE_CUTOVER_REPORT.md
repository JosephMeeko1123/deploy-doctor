# Sample cutover diagnostic: finished app, blocked deployment

**Artifact:** synthetic local React/Vite/Node fixture

**Production host, account, database, DNS, or credentials used:** none

**External changes made:** none

## Finding

The application is represented as feature-complete, but its deployment contract
cannot reproduce the working development environment. Deploy Doctor finds seven
concrete blockers before any hosting action:

| Check | Broken state | Corrected state |
| --- | --- | --- |
| Environment contract | `API_BASE_URL` and `PUBLIC_ORIGIN` undocumented | Required names documented exactly |
| Secret handling | Two credential-like values in `.env.production` | Examples contain placeholders only |
| Build artifact | Config points at missing `build/` | Existing `dist/` selected |
| Start command | References missing server file | Existing `server.mjs` selected |
| Build command | Valid package script | Valid package script |
| SPA routing | No fallback rewrite | Fallback rewrite required |
| CORS | Wildcard origin | Exact HTTPS application origin |
| Health check | `/healthz` absent | `/healthz` implemented |

## Focused repair

The corrected fixture aligns the environment-name contract, keeps production
values out of source, binds deployment commands to real artifacts, enables the
SPA fallback, narrows CORS, and exposes a deterministic health endpoint.

## Regression evidence

- Dependency-free Node scanner.
- Ten tests pass.
- Broken fixture exits non-zero with seven blockers.
- Corrected fixture exits zero with all eight checks passing.

## Real rescue handoff

A buyer would receive the smallest configuration/code patch that resolves one
agreed cutover blocker, the exact diagnostic output, an approved no-charge smoke
test, and concise rollback/handover notes. This sample does not claim a live
deployment occurred and is not a security or compliance audit.
