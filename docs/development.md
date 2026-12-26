# Development

[← Bia](../README.md) · [Architecture](architecture.md) · **Development** · [Deploy](deploy.md) · [Logs](logs.md)

To start it locally, see [Quick start](../README.md#side-b-quick-start).

## Scripts

| Script                       | What it does                                                                              |
| ---------------------------- | ----------------------------------------------------------------------------------------- |
| `start`                      | Dev server with `.env`                                                                    |
| `build`                      | Contract + `dist/bia` (browser and server) + `dist/package`                               |
| `package:build`              | Only the client, `dist/package`                                                           |
| `start:prod`                 | Runs the build                                                                            |
| `test`                       | `test:server` (server and client: Vitest, node) and `test:web` (Angular unit-test, jsdom) |
| `test:coverage`              | Both with coverage, 80% thresholds                                                        |
| `typecheck`                  | `tsc --noEmit`, including specs and mocks                                                 |
| `docker:build`               | Image `xutyxd/bia` from `dist/bia` (pushes it; `PUSH=false` to only build it)             |
| `docker:build:docs`          | Image `xutyxd/bia-docs` from the contract (same)                                          |
| `ory:up` / `ory:down`        | Local Kratos, Keto, Hydra and Mailpit                                                     |
| `ory:grant-admin -- <email>` | Makes an identity administrator                                                           |

## Layout

| Folder         | What it has                                                                                                                                                                                                                                                                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/guides/` | The [guides](https://litline.github.io/bia/), static HTML: Spanish at the root and English in `en/`, with the same sections and one screenshot per language. `.github/workflows/pages.yml` publishes them as they are |
| `src/openapi/` | Contract of the API. `openapi:build` bundles, lints, generates the types and the docs (`docs/index.html`)                                                                                                                                                                                                                                          |
| `src/package/` | Client of the API and types of the contract (`@package`). Published as `@litline/bia`                                                                                                                                                                                                                                                               |
| `src/server/`  | Express + Inversify. A layer per service of Ory (`kratos/`, `hydra/`, `keto/`), each with its controller under `/api/admin` and one folder per module (`controllers`, `services`, `interfaces`, `middlewares`, `schemas`, `functions`, `*.tokens.ts`); `auth/` is the session and the permission of the user, `access/` who can use each area, `crosscutting/ory` the errors of Ory |
| `src/ssr/`     | Angular: `self-service/`, `oauth2/`, `account/`, `admin/` (`kratos/`, `hydra/`, `keto/`), `common/` and `i18n/`                                                                                                                                                                                                                                    |
| `ory/`         | Configuration of the local Kratos, Keto and Hydra                                                                                                                                                                                                                                                                                                  |
| `mocks/`       | Fixtures of the specs (`@mocks/*`)                                                                                                                                                                                                                                                                                                                 |
| `scripts/`     | Build of the client, administrator grant, versions and images of a release                                                                                                                                                                                                                                                                         |

## Client

`src/package` ([`@litline/bia`](../src/package/README.md)) is the only place that knows the API: plain TypeScript over `fetch`, typed by the contract and without Angular, so React, Vue, Node... can use it. Angular here is one more consumer.

- In Angular it is injected with `CommonTokens.AUTH_API`. Do not use `HttpClient`: a new endpoint is a method of the client.
- `npm run package:build` leaves it in `dist/package`, what a release publishes to npm.

## Release

The repository lives in a self-hosted Forgejo ([git.xuty.dev/xuty-lab/bia](https://git.xuty.dev/xuty-lab/bia)) and GitHub is its mirror. Two workflows take part in a release:

1. **Forgejo**, `.forgejo/workflows/main.yml`, on every push to `main` and `develop` (pull requests only build and test): build, typecheck, tests with coverage, then [semantic-release](https://semantic-release.gitbook.io) (`release.config.mjs`) from the [Conventional Commits](https://www.conventionalcommits.org) since the last tag. It creates the version: the image of the author's cluster, the tag and the release notes.
2. **GitHub**, `.github/workflows/main.yml`, when the mirror brings that tag: builds that version again and publishes it. Never create a tag on GitHub: the mirror deletes the ones Forgejo does not have.

What GitHub publishes:

| Deliverable                     | Where                                               | What it has                                                                                                                       |
| ------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `@litline/bia`                   | npm, with provenance                                | The client, `dist/package`                                                                                                        |
| `xutyxd/bia:<version>`          | Docker Hub, `linux/amd64` and `linux/arm64`         | The application, `dist/bia`. Listens on 4000, runs as `node` and supports a read-only file system. Probes: `GET /health-check`    |
| `xutyxd/bia-docs:<version>`     | Docker Hub, `linux/amd64` and `linux/arm64`         | Docs of the API at `/` and the contract at `/specification.json` (`?download` to save it). Listens on 80. Probes: `GET /health`   |
| Tag and release notes           | GitHub releases                                     | The changelog: features and fixes since the previous version                                                                      |

`main` releases `latest` (npm dist-tag and image tag); `develop` releases prereleases (`1.2.0-next.1`) on `next`. The version is written in `package.json`, `src/package/package.json` and `info.version` of the contract (`scripts/sync-version.mjs`) and everything is built again with it before publishing; nothing is committed back.

**What is running**: the footer of every screen shows the version, and `/health-check` also the commit (`revision`). The images carry both as labels, so one that was only downloaded can be checked too:

```bash
curl -s https://auth.xuty.dev/health-check
docker inspect -f '{{json .Config.Labels}}' xutyxd/bia:latest
```

Secrets of the repository (Settings → Secrets and variables → Actions):

| Secret               | For                                                                                           |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `NPM_TOKEN`          | Publishing `@litline/bia` (granular token with publish rights), until trusted publishing is set |
| `DOCKERHUB_USERNAME` | Docker Hub user that owns `xutyxd/bia` and `xutyxd/bia-docs`                                  |
| `DOCKERHUB_TOKEN`    | Access token of that user, with read and write                                                |

`GITHUB_TOKEN` is the one of the workflow. To build an image by hand: `npm run build && PUSH=false npm run docker:build`.
