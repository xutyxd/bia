# Bia

Self-service UI and BFF of the Ory suite (Kratos, Hydra and Keto), served at `https://auth.xuty.dev`. Angular 22 (SSR) + Express, with the components of [`@xutyxd/shell-84`](https://www.npmjs.com/package/@xutyxd/shell-84).

- **Self-service** (`/login`, `/registration`, `/recovery`, `/verification`, `/settings`, `/error`, `/logout`): the screens Kratos has configured as `ui_url`. Their forms work without JavaScript (passkeys and security keys need it).
- **Account** (`/settings`): the console of the user. Security and sessions (password, authenticator app, backup codes, security keys, linked accounts and the devices with an open session, which can be closed), profile data and passkeys.
- **Administration** (`/admin`), one section per service of Ory:
    - **Kratos** (`/admin/kratos`): identities (search, create, edit, deactivate, delete, recovery code), sessions (list, revoke) and messages sent by Kratos. The detail of an identity also shows its connected applications (Hydra consents) and its direct permissions (Keto tuples).
    - **Hydra** (`/admin/hydra`): OAuth2 clients (filter, create, edit, rotate secret, revoke tokens, delete), consents of a subject (revoke one or all, close its OAuth2 login session), signing keys (rotate, delete, public JSON), trusted JWT issuers and token introspection.
    - **Keto** (`/admin/keto`): relation tuples (combinable filters, create with subject id or subject set, batch changes, delete), permission check with its time, expand tree and the namespaces of the OPL, which feed every dropdown.
    - Ids of identities that Hydra (subject) and Keto (subject id) show are resolved to their email, with a link to the identity.
- **OAuth2 provider** (`/oauth2/login`, `/oauth2/consent`, `/oauth2/logout`, `/oauth2/registration`): the screens Hydra has configured as `urls.*`, so OAuth2 clients registered in Hydra can complete the `authorization_code` flow with the accounts of Kratos.
- **Client** (`@xutyxd/bia`): the API as a TypeScript package, for this app and any other frontend.
- **Languages**: Spanish (default) and English. The selector of the top bar keeps the choice in a cookie; without it, the `Accept-Language` of the browser decides.
- **Guides** (`/guides/`, in Spanish): how to run Kratos, Hydra, Keto and Oathkeeper with Bia, task by task, for any installation. Static pages of [`docs/guides`](docs/guides), linked from the menu of the administration. Only administrators can open them: the server checks it on every file.

Not covered yet by the application: Oathkeeper.

## Start

Needs Docker and Node 24. Uses a throwaway Kratos, Keto and Hydra in memory, with the identity schema and permissions of the cluster, and every sign-in method enabled.

```bash
cp .env.example .env
npm install
npm run ory:up
npm start                  # http://localhost:4200
```

Create an account at `/registration`, then make it administrator:

```bash
npm run ory:grant-admin -- user@example.com
```

Mails (verification, recovery and sign-in codes) are at http://localhost:8025. `npm run ory:down` deletes everything.

## Sign-in methods

The screens render whatever methods Kratos offers, each with its place in the design:

| Method                         | Kratos (`selfservice.methods`) | On the screens                                                                                        |
| ------------------------------ | ------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Password                       | `password`                     | Main button of the login; card `KEY-02` in the console                                                |
| Code by email                  | `code`                         | "Send me a code" next to the password; registration and recovery in two steps (`STEP 01/02`)          |
| Passkeys                       | `passkey`                      | Button that runs the script of Kratos (`webauthn.js`), autofill in the identifier; tab Passkeys       |
| Security keys (FIDO2)          | `webauthn`                     | Second factor; card `KEY-03` with the registered keys                                                 |
| Authenticator app (TOTP)       | `totp`                         | Second factor; card `MFA-01` with the QR and the secret (hidden, with copy)                           |
| Backup codes                   | `lookup_secret`                | Second factor; card `REC-02`, codes in a well with copy, used ones struck through                     |
| Social sign in (OIDC)          | `oidc`                         | One keycap per provider under the form; card `SSO-01` to link and unlink                              |
| Profile (two-step registration) | `profile`                     | Step 1 of the registration asks for the traits, step 2 for the credentials                            |

`ory/kratos.yml` enables all of them but OIDC (there is a commented GitHub example). Kratos does not allow the code as passwordless and as second factor at the same time: the local one uses it as passwordless.

Each method needs its credential in the identity schema (`ory/identity.schema.json`): `webauthn.identifier`, `passkey.display_name`, `totp.account_name` and `code.identifier` on the email trait. In the cluster the schema only has the password: see [Deploy](#deploy).

## Client

`src/package` is the only place that knows the API: plain TypeScript over `fetch`, typed by the contract and without Angular, so React, Vue, Node... can use it. Angular here is one more consumer.

```bash
npm install @xutyxd/bia
```

```ts
import { BiaApiClient, BiaApiError } from '@xutyxd/bia';

const auth = new BiaApiClient('https://auth.xuty.dev', {
    onUnauthenticated: () => location.assign('https://auth.xuty.dev/login'),
});

const me = await auth.me.get();
const { data } = await auth.admin.kratos.identities.list({ search: 'ada@example.com' });
const { allowed } = await auth.admin.keto.check({
    namespace: 'Resource',
    object: 'doc',
    relation: 'read',
    subjectId: me.id,
});

try {
    await auth.admin.kratos.identities.create({ schemaId: 'default', traits: { email: 'ada@example.com' } });
} catch (error) {
    if (error instanceof BiaApiError && error.status === 409) {
        // Already exists
    }
}
```

| Group          | Methods                                                                                                                                                                                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `me`           | `get`, `sessions`, `revokeSession`, `revokeOtherSessions`                                                                                                                                                                                                                     |
| `oauth2`       | `login`, `consent`, `logout` (each with `get`, `accept`, `reject`)                                                                                                                                                                                                            |
| `selfService`  | `flow`, `error`                                                                                                                                                                                                                                                               |
| `admin.kratos` | `identities` (`list`, `get`, `create`, `update`, `delete`, `createRecoveryCode`, `sessions`, `revokeSessions`), `sessions` (`list`, `revoke`), `messages` (`list`), `schemas` (`list`)                                                                                        |
| `admin.hydra`  | `clients` (`list`, `get`, `create`, `update`, `delete`, `rotateSecret`, `revokeTokens`), `subjects` (`consents`, `revokeConsents`, `revokeLoginSessions`), `keys` (`list`, `create`, `delete`), `trustedIssuers` (`list`, `get`, `create`, `delete`), `tokens` (`introspect`) |
| `admin.keto`   | `relationTuples` (`list`, `create`, `patch`, `delete`), `check`, `expand`, `namespaces`                                                                                                                                                                                       |
| (root)         | `healthCheck`                                                                                                                                                                                                                                                                 |

- **From the browser** the session cookie goes on its own. The origin of the frontend has to be in `ALLOWED_ORIGINS`.
- **From a server** (SSR) pass the cookies of the user's request: `new BiaApiClient(url, { cookie })`.
- Every call rejects with `BiaApiError` (`status`, `reason`) when the answer is not a 2xx.
- In Angular it is injected with `CommonTokens.AUTH_API`. Do not use `HttpClient`: a new endpoint is a method of the client.

`npm run package:build` leaves it in `dist/package`, what a release publishes to npm.

## How it works

```
browser ──GET /login──────────────▶ BFF ──303──▶ Kratos starts a flow ──▶ /login?flow=<id>
browser ──GET /login?flow=<id>────▶ BFF reads the flow and renders its form
browser ──POST form───────────────▶ Kratos (passwords never go through the BFF)
browser ──/api/admin/*────────────▶ BFF: origin → session (Kratos) → permission (Keto) → /kratos, /hydra or /keto
```

OAuth2 (`authorization_code`), with Hydra as provider and Kratos as the accounts:

```
app ──────/oauth2/auth─────────────▶ Hydra ──302──▶ /oauth2/login?login_challenge=
browser ──GET /oauth2/login────────▶ BFF: no session → /login?return_to=/oauth2/login?login_challenge= (Kratos, and back)
                                     BFF: session → accepts the login (subject = id of the identity) ──303──▶ Hydra
Hydra ──302──▶ /oauth2/consent?consent_challenge=
browser ──GET /oauth2/consent──────▶ BFF: already granted or `skip_consent` → accepts ──303──▶ Hydra
                                     BFF: if not, Angular shows the client and its scopes
browser ──POST /api/oauth2/consent/accept ▶ BFF ──▶ { redirectTo } ──▶ Hydra ──303──▶ redirect_uri?code=
```

- **Login** has no screen of its own: `/oauth2/login` answers with a redirect, and Angular only renders it to explain an error. When Hydra says `skip` it is accepted as it is; `prompt=login` and `max_age` send to the login of Kratos again (`refresh=true`) unless the user logged in during the last minute. Hydra remembers the login while the session of Kratos lasts (`remember_for`), and gets its id (`identity_provider_session_id`).
- **Consent** belongs to one user: reading or accepting it needs the session of Kratos of its subject (403 otherwise). Only scopes the client asked for are granted, `openid` can not be unchecked, and the ID token gets the claims of `email` (`email`, `email_verified`) and `profile` (`name`, `given_name`, `family_name`, `preferred_username`) from the traits. "Remember" keeps it until the user or an administrator revokes it (`/admin/hydra`, consents of a subject).
- **Logout** (`/oauth2/sessions/logout` of Hydra) is confirmed by the user, so no page can log anybody out by surprise. Accepting it also closes the session of Kratos of the browser.
- **Requests already answered** (back button): Hydra answers 410 with where to go, and the BFF follows it.
- **Registration** (`prompt=registration`): `/oauth2/registration` sends to the registration of Kratos, which comes back to the login.
- Accepting and rejecting go through `/api/oauth2`, with the same `Origin` check as `/api/me`.

- **Forms are whatever Kratos sends**: a new trait or method shows up without code (see [Sign-in methods](#sign-in-methods)). Texts are translated by message id in `src/ssr/app/i18n/es.json`, falling back to the text of Kratos.
- **Administrators** have the permission `configure` on `Application:bia` in Keto. It is checked on every request; if Keto does not answer, nobody gets in.
- **CSRF**: the session cookie is shared by every subdomain, so `/api/admin` and `/api/me` only accept changes whose `Origin` is `PUBLIC_URL` or one of `ALLOWED_ORIGINS`. An allowed origin can do whatever its user can, administration included: add only our own frontends.
- **One-time codes** sent to users are never shown: the body of the messages is left out and the codes of the subject are masked.
- An administrator can not deactivate or delete itself.
- **Secrets of OAuth2 clients** are shown once, when the client is created or its secret rotated: Hydra only keeps a hash. Private parts of keys (`d`, `p`, `q`…) never leave the BFF.
- **Clients managed by hydra-maester** (`OAuth2Client` resources of the cluster) can be edited here, but the operator writes them back from their manifest: change them there.
- **Tokens** are revoked per client (all of its tokens) or per consent (those of a subject and an application). Hydra has no admin endpoint to revoke a single token.
- **Namespaces** are read from the OPL file Keto loads (`KETO_NAMESPACES_FILE`): relations, the types each one accepts and the permissions. Without it the screens still work, with free text instead of dropdowns.

### Try it locally

With `ory:up` and `start` running and an account created, register a client in the local Hydra and start a flow in the browser:

```bash
curl -s -X POST localhost:4445/admin/clients -H 'Content-Type: application/json' -d '{
  "client_name": "Local app",
  "grant_types": ["authorization_code", "refresh_token"],
  "response_types": ["code"],
  "scope": "openid offline_access email profile",
  "redirect_uris": ["http://127.0.0.1:5555/callback"],
  "token_endpoint_auth_method": "client_secret_basic"
}'
```

Open `http://localhost:4444/oauth2/auth?client_id=<client_id>&response_type=code&scope=openid%20email&redirect_uri=http://127.0.0.1:5555/callback&state=12345678`: after the login and the consent the browser lands on the `redirect_uri` with `?code=` (nothing listens there; copy it from the address bar). Exchange it with `curl -u <client_id>:<client_secret> localhost:4444/oauth2/token -d grant_type=authorization_code -d code=<code> -d redirect_uri=http://127.0.0.1:5555/callback`. `http://localhost:4444/oauth2/sessions/logout` shows the logout.

## Layout

| Folder         | What it has                                                                                                                                                                                                                                                                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/guides/` | Guides for administrators, static HTML. `guides:build` copies them next to the server, never to the public files                                                                                                                                                                                                                                   |
| `src/openapi/` | Contract of the API. `openapi:build` bundles, lints, generates the types and the docs (`docs/index.html`)                                                                                                                                                                                                                                          |
| `src/package/` | Client of the API and types of the contract (`@package`). Published as `@xutyxd/bia`                                                                                                                                                                                                                                                              |
| `src/server/`  | Express + Inversify. A layer per service of Ory (`kratos/`, `hydra/`, `keto/`), each with its controller under `/api/admin` and one folder per module (`controllers`, `services`, `interfaces`, `middlewares`, `schemas`, `functions`, `*.tokens.ts`); `auth/` is the session and the permission of the user, `crosscutting/ory` the errors of Ory |
| `src/ssr/`     | Angular: `self-service/`, `oauth2/`, `account/`, `admin/` (`kratos/`, `hydra/`, `keto/`) and `common/`                                                                                                                                                                                                                                             |
| `ory/`         | Configuration of the local Kratos, Keto and Hydra                                                                                                                                                                                                                                                                                                  |
| `mocks/`       | Fixtures of the specs (`@mocks/*`)                                                                                                                                                                                                                                                                                                                 |

## Design

The screens follow the Bia identity design system, built with `@xutyxd/shell-84` (its tokens, fonts and theme come from `angular.json > styles`):

- **Chassis**: top bar (`app-header`) with the silkscreen code of the system (`SYS.01 // AUTH`, `SYS.04 // CONSOLE`, `SYS.05 // ADMIN`…), language selector, theme toggle and sign out; footer with the running version (`APP_VERSION`).
- **Auth deck** (`app-deck`): the card of the flows, with a led, the short id of the flow and the time left until it expires.
- **Console**: tabs per section, a card per method with its code (`MFA-01 // TOTP`) and its state, sessions in a table.
- **Administration**: sidenav with the three services, tables and dialogs of shell-84.
- Light, dark or the one of the system (`bia-theme` in `localStorage`).

Messages of shell-84 components (paginator, password toggle, copy…) are translated with the rest (`s84.*`).

## Translations

`src/ssr/app/i18n/es.json` and `en.json`, loaded with Transloco. The language comes from the cookie `bia-lang` (set by `?lang=` on any screen), then from `Accept-Language`, then Spanish; it is chosen on the server, so the HTML already comes translated.

- **Messages of Kratos** are translated by id (`kratos.<id>`) only in Spanish: in English the screens show the text Kratos sends, with its values.
- Both files must have the same keys and placeholders: `translations.spec.ts` checks it.

## Layout

| Folder         | What it has                                                                                                                                                                                                                                                                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/openapi/` | Contract of the API. `openapi:build` bundles, lints, generates the types and the docs (`docs/index.html`)                                                                                                                                                                                                                                          |
| `src/package/` | Client of the API and types of the contract (`@package`). Published as `@xutyxd/bia`                                                                                                                                                                                                                                                               |
| `src/server/`  | Express + Inversify. A layer per service of Ory (`kratos/`, `hydra/`, `keto/`), each with its controller under `/api/admin` and one folder per module (`controllers`, `services`, `interfaces`, `middlewares`, `schemas`, `functions`, `*.tokens.ts`); `auth/` is the session and the permission of the user, `crosscutting/ory` the errors of Ory |
| `src/ssr/`     | Angular: `self-service/`, `oauth2/`, `account/`, `admin/` (`kratos/`, `hydra/`, `keto/`), `common/` and `i18n/`                                                                                                                                                                                                                                    |
| `ory/`         | Configuration of the local Kratos, Keto and Hydra                                                                                                                                                                                                                                                                                                  |
| `mocks/`       | Fixtures of the specs (`@mocks/*`)                                                                                                                                                                                                                                                                                                                 |
| `scripts/`     | Build of the client, administrator grant, versions and images of a release                                                                                                                                                                                                                                                                         |

## Scripts

| Script                       | What it does                                                                              |
| ---------------------------- | ----------------------------------------------------------------------------------------- |
| `start`                      | Dev server with `.env`                                                                    |
| `build`                      | Contract + `dist/bia` (browser and server) + `dist/package`                               |
| `guides:build`               | Copies `docs/guides` to `dist/bia/guides`                                                 |
| `package:build`              | Only the client, `dist/package`                                                           |
| `start:prod`                 | Runs the build                                                                            |
| `test`                       | `test:server` (server and client: Vitest, node) and `test:web` (Angular unit-test, jsdom) |
| `test:coverage`              | Both with coverage, 80% thresholds                                                        |
| `typecheck`                  | `tsc --noEmit`, including specs and mocks                                                 |
| `docker:build`               | Image `xutyxd/bia` from `dist/bia` (pushes it; `PUSH=false` to only build it)             |
| `docker:build:docs`          | Image `xutyxd/bia-docs` from the contract (same)                                          |
| `ory:up` / `ory:down`        | Local Kratos, Keto, Hydra and Mailpit                                                     |
| `ory:grant-admin -- <email>` | Makes an identity administrator                                                           |

## Environment

| Variable               | Default                                        | In the cluster                                                                     |
| ---------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------- |
| `SERVER_PORT`          | `4200`                                         | `4000` (set by the image)                                                          |
| `SSR_URL`              | `http://localhost`                             | default: the server calls itself. Without port                                     |
| `PUBLIC_URL`           | `http://localhost:4200`                        | `https://auth.xuty.dev`                                                            |
| `ALLOWED_ORIGINS`      | none                                           | origins of other frontends that call the API from the browser, separated by commas |
| `KRATOS_PUBLIC_URL`    | `http://localhost:4433`                        | `http://kratos-public.identity.svc.cluster.local`                                  |
| `KRATOS_BROWSER_URL`   | `KRATOS_PUBLIC_URL`                            | `https://api-auth.xuty.dev`                                                        |
| `KRATOS_ADMIN_URL`     | `http://localhost:4434`                        | `http://kratos-admin.identity.svc.cluster.local`                                   |
| `KETO_READ_URL`        | `http://localhost:4466`                        | `http://keto-read.identity.svc.cluster.local`                                      |
| `KETO_WRITE_URL`       | `http://localhost:4467`                        | `http://keto-write.identity.svc.cluster.local`                                     |
| `KETO_NAMESPACES_FILE` | none (no dropdowns)                            | `/etc/keto-opl/namespaces.ts`, the OPL of Keto mounted as a file                   |
| `KETO_APPLICATION`     | `bia`                                          | default                                                                            |
| `HYDRA_ADMIN_URL`      | `http://localhost:4445`                        | `http://hydra-admin.identity.svc.cluster.local:4445`                               |
| `HYDRA_KEY_SETS`       | `hydra.openid.id-token,hydra.jwt.access-token` | default: the sets Hydra signs with. Separated by commas                            |
| `NG_ALLOWED_HOSTS`     | `localhost` and `auth.xuty.dev` (angular.json) | only for other hosts. Angular answers 400 to hosts it does not know                |
| `APP_VERSION`          | none                                           | set by the image: the version of the release, shown in the footer                  |

It has no secrets.

## Release

`.github/workflows/main.yml`, on every push to `main` and `develop` (pull requests only build and test): build, typecheck, tests with coverage, then [semantic-release](https://semantic-release.gitbook.io) (`release.config.mjs`) from the [Conventional Commits](https://www.conventionalcommits.org) since the last tag:

| Deliverable                     | Where                                               | What it has                                                                                                                       |
| ------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `@xutyxd/bia`                   | npm, with provenance                                | The client, `dist/package`                                                                                                        |
| `xutyxd/bia:<version>`          | Docker Hub, `linux/amd64` and `linux/arm64`         | The application, `dist/bia`. Listens on 4000, runs as `node` and supports a read-only file system. Probes: `GET /health-check`    |
| `xutyxd/bia-docs:<version>`     | Docker Hub, `linux/amd64` and `linux/arm64`         | Docs of the API at `/` and the contract at `/specification.json` (`?download` to save it). Listens on 80. Probes: `GET /health`   |
| Tag and release notes           | GitHub releases                                     | The changelog: features and fixes since the previous version                                                                      |

`main` releases `latest` (npm dist-tag and image tag); `develop` releases prereleases (`1.2.0-next.1`) on `next`. The version is written in `package.json`, `src/package/package.json` and `info.version` of the contract (`scripts/sync-version.mjs`) and everything is built again with it before publishing; nothing is committed back.

Secrets of the repository (Settings → Secrets and variables → Actions):

| Secret               | For                                                                                           |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `NPM_TOKEN`          | Publishing `@xutyxd/bia` (granular token with publish rights), until trusted publishing is set |
| `DOCKERHUB_USERNAME` | Docker Hub user that owns `xutyxd/bia` and `xutyxd/bia-docs`                                  |
| `DOCKERHUB_TOKEN`    | Access token of that user, with read and write                                                |

`GITHUB_TOKEN` is the one of the workflow. To build an image by hand: `npm run build && PUSH=false npm run docker:build`.

## Deploy

In `xuty-dev` (`~/Documentos/dev/infra/xuty-dev`), with the image `xutyxd/bia:<version>`. Kratos already sends its `ui_url` and `allowed_return_urls` to `https://auth.${BASE_DOMAIN}`, and Hydra its `urls.login`, `urls.consent`, `urls.logout` and `urls.registration` to `/oauth2/*` of this app: they need no change.

1. **The application**: `apps/bia/`, like `apps/xuty-dev` (base Deployment/Service/Ingress, `namePrefix: bia-`, label `app: bia`, its namespace `bia`), and add it to `apps/kustomization.yaml`. Patches:
    - Deployment: image `xutyxd/bia:<version>`, `containerPort: 4000`, probes `GET /health-check` on 4000, `readOnlyRootFilesystem: true`, `runAsNonRoot: true`, and the variables of [Environment](#environment) (a ConfigMap; none is secret).
    - Service: port 80 → 4000. Ingress: host `auth.${BASE_DOMAIN}`.
2. **NetworkPolicies of `identity`**: they block it today (those of Kratos, Hydra and Keto have a `TODO(identity-ui)`). The same rule in each, with its ports:

    ```yaml
    # identity/kratos/networkpolicy.yaml: 4433 (flows) and 4434 (administration of identities)
    # identity/hydra/networkpolicy.yaml: 4445 (accept login, consent and logout; administration)
    # identity/keto/networkpolicy.yaml: 4466 in keto-read and 4467 in keto-write
    - from:
          - namespaceSelector:
                matchLabels:
                    kubernetes.io/metadata.name: bia
            podSelector:
                matchLabels:
                    app: bia
      ports:
          - protocol: TCP
            port: 4433
          - protocol: TCP
            port: 4434
    ```

3. **The OPL of Keto**: mount it in the pod and set `KETO_NAMESPACES_FILE=/etc/keto-opl/namespaces.ts`. A ConfigMap can not be mounted from another namespace: generate one in `bia` from the same file, `identity/keto/namespaces.keto.ts`, with a `configMapGenerator` like the one of `identity/keto/kustomization.yaml`, so both always load the same model. Its namespace `Application` is the one that gives `configure` on `Application:bia`.
4. **More sign-in methods** (optional; today the cluster only has password): enable them in `identity/kratos/helmrelease.yaml` (`selfservice.methods`, as in `ory/kratos.yml`; `passkey` and `webauthn` with `rp.id: ${BASE_DOMAIN}` and `rp.origins: [https://auth.${BASE_DOMAIN}]`) and add their credentials to `identity/kratos/identity.schema.json` (see [Sign-in methods](#sign-in-methods); `ory/identity.schema.json` is the same schema with them). With `totp`, `webauthn` or `lookup_secret`, `session.whoami.required_aal: highest_available` and `settings.required_aal: highest_available` ask for the second factor to those who have one.
5. **The first administrator**, once it has an account:

    ```bash
    kubectl -n identity port-forward svc/kratos-admin 4434:80
    kubectl -n identity port-forward svc/keto-write 4467:80
    npm run ory:grant-admin -- user@example.com
    ```

    `keto-write` only accepts pods with `keto-write-access: "true"`; a port-forward reaches the pod through the kubelet, which NetworkPolicies usually do not filter.
