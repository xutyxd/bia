# Bia

<p align="center">
  <a href="https://github.com/litline/bia">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg">
      <img alt="Bia, the front door of your Ory stack: sign in, accounts and permissions. Ana arrives and the door lights up; Leo is not allowed and goes back" src="assets/hero-light.svg" width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://github.com/litline/bia/releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/litline/bia?style=flat-square&labelColor=161717&color=12a066"></a>
  <a href="https://github.com/litline/bia/actions/workflows/main.yml"><img alt="Build status" src="https://img.shields.io/github/actions/workflow/status/litline/bia/main.yml?branch=main&style=flat-square&labelColor=161717"></a>
  <a href="https://hub.docker.com/r/xutyxd/bia"><img alt="Docker image" src="https://img.shields.io/docker/v/xutyxd/bia?sort=semver&label=docker&style=flat-square&labelColor=161717&color=1787c4"></a>
  <a href="https://www.npmjs.com/package/@litline/bia"><img alt="npm version" src="https://img.shields.io/npm/v/@litline/bia?style=flat-square&labelColor=161717&color=d94c97"></a>
  <img alt="Ory v26.2" src="https://img.shields.io/badge/ory-v26.2-e8641b?style=flat-square&labelColor=161717">
</p>

<p align="center">
  <a href="#quick-start"><b>Quick start</b></a> ·
  <a href="https://litline.github.io/bia/en/"><b>Guides</b></a> ·
  <a href="docs/architecture.md"><b>Architecture</b></a> ·
  <a href="docs/development.md"><b>Development</b></a> ·
  <a href="docs/deploy.md"><b>Deploy</b></a> ·
  <a href="src/package/README.md"><b>TypeScript client</b></a>
</p>

**Bia** is the missing front of an [Ory](https://www.ory.com) stack: the login, registration, recovery
and account screens of **Kratos**, the login and consent of **Hydra**, and one admin console for both
and for the permissions of **Keto**. Angular SSR on top of Express, dressed with
[Litline](https://github.com/litline/design).

New to Ory or to Bia? The **[guides](https://litline.github.io/bia/en/)** explain it in two minutes and then go task by task, in English and [Spanish](https://litline.github.io/bia/).

> In Greek myth, *Bia* (force) is the sister of *Kratos* (power). He keeps the identities; she stands at the door.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/screens/graph-dark.webp">
    <img alt="Graph of the relations of Ory Keto, with Ana selected: her lines go through a group and a role to an application, an organization and some resources, and the permissions she has are lit" src="assets/screens/graph-light.webp" width="100%">
  </picture>
  <br><b>Keto</b>: pick someone and see what they can do, and why
</p>

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screens/login-dark.webp">
        <img alt="Sign in screen with password, code by email and passkey" src="assets/screens/login-light.webp">
      </picture>
      <p align="center"><b>Sign in</b>: password, code or passkey</p>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screens/settings-dark.webp">
        <img alt="Account console with password, backup codes, security keys and authenticator app" src="assets/screens/settings-light.webp">
      </picture>
      <p align="center"><b>Account</b>: second factors, devices and profile</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screens/identities-dark.webp">
        <img alt="Administration of the identities of Ory Kratos" src="assets/screens/identities-light.webp">
      </picture>
      <p align="center"><b>Kratos</b>: identities, sessions and messages</p>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screens/clients-dark.webp">
        <img alt="Administration of the OAuth2 clients of Ory Hydra" src="assets/screens/clients-light.webp">
      </picture>
      <p align="center"><b>Hydra</b>: OAuth2 clients, consents, keys and tokens</p>
    </td>
  </tr>
</table>

## Features

- **Every Kratos flow.** Login, registration, recovery, verification, settings and logout. A new trait or
  method in Kratos shows up without writing code, and the forms work without JavaScript.
- **Every way in.** Password, code by email, passkeys, security keys, authenticator app, backup codes and
  social sign in: whatever Kratos has enabled.
- **OAuth2 and OpenID Connect provider.** Login, consent and logout screens for Hydra, so your apps sign in
  with the accounts of Kratos.
- **One admin console.** Identities, sessions, OAuth2 clients, consents, signing keys, relation tuples,
  permission checks and expand trees, with ids resolved to emails.
- **Safe by default.** Passwords go straight to Kratos and never through Bia. Administrators are a permission
  in Keto, checked on every request, and each area can be granted apart, to view or to manage.
- **Not only for administrators.** Give each section to whoever needs it, by person or by profile, from a screen
  without tuples, and let someone responsible for a section decide who else gets in.
- **Accountable.** Every change and every look at sensitive data is written with who, when and from where, as JSON
  lines for Loki, VictoriaLogs or whatever you use.
- **Yours to extend.** The API is a typed [TypeScript client](src/package/README.md) for any frontend.
- **Light, dark, Spanish and English.** Chosen on the server, so the HTML already comes right.

| | Service | What Bia puts in front |
| --- | --- | --- |
| <img alt="" src="assets/spark-green.svg" width="16"> | **Kratos** | Self-service flows, account console, identities, sessions, messages |
| <img alt="" src="assets/spark-blue.svg" width="16"> | **Hydra** | Login, consent and logout, clients, consents, keys, trusted issuers, introspection |
| <img alt="" src="assets/spark-orange.svg" width="16"> | **Keto** | Live graph of the relations, relation tuples, permission check, expand tree, namespaces |
| <img alt="" src="assets/spark-gray.svg" width="16"> | **Oathkeeper** | Not covered yet |

## Quick start

Needs Docker and Node 24. It starts a throwaway Kratos, Keto and Hydra in memory, with every sign-in method
enabled except social sign in:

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

### With your own Ory

The image listens on 4000 and has no secrets. Point it to your services:

```bash
docker run -p 4000:4000 \
  -e PUBLIC_URL=https://auth.example.com \
  -e NG_ALLOWED_HOSTS=auth.example.com \
  -e KRATOS_PUBLIC_URL=http://kratos:4433 \
  -e KRATOS_BROWSER_URL=https://kratos.example.com \
  -e KRATOS_ADMIN_URL=http://kratos:4434 \
  -e KETO_READ_URL=http://keto:4466 \
  -e KETO_WRITE_URL=http://keto:4467 \
  -e HYDRA_ADMIN_URL=http://hydra:4445 \
  xutyxd/bia
```

Kratos has to send its `ui_url` to Bia, and Hydra its `urls.*` to `/oauth2/*`: see [`ory/`](ory) for a working
configuration and [Deploy](docs/deploy.md) for every variable and a Kubernetes example.

## How it fits

```mermaid
flowchart LR
    browser([Browser]) --> bia[Bia]
    app([Your apps]) -- OAuth2 / OIDC --> hydra[Hydra]
    hydra -- login and consent --> bia
    browser -- passwords --> kratos[Kratos]
    bia -- flows and identities --> kratos
    bia -- clients and consents --> hydra
    bia -- permissions --> keto[Keto]

    classDef door fill:#0c100f,stroke:#3fd996,stroke-width:2px,color:#dbe3de
    classDef service fill:#0c100f,stroke:#6a6e6c,color:#dbe3de
    classDef outside fill:none,stroke:#85847c
    class bia door
    class kratos,hydra,keto service
    class browser,app outside
```

The whole path of a request, the OAuth2 flow and the security rules are in [Architecture](docs/architecture.md).

## Documentation

| | What it has |
| --- | --- |
| [Guides](https://litline.github.io/bia/en/) | What each piece does and how to run Kratos, Hydra, Keto and Oathkeeper with Bia, task by task ([in Spanish](https://litline.github.io/bia/)) |
| [Architecture](docs/architecture.md) | Screens, sign-in methods, how a request travels, security rules, design and translations |
| [Development](docs/development.md) | Scripts, folders, client and releases |
| [Deploy](docs/deploy.md) | Environment variables and a Kubernetes deployment |
| [Logs and audit](docs/logs.md) | What Bia writes, who did what, and queries for Loki and VictoriaLogs |
| [TypeScript client](src/package/README.md) | `@litline/bia`: install, examples and methods |

## License

[MIT](LICENSE): use it, change it and ship it, also in closed products, keeping its notice.

What Bia distributes keeps its own license:

- **Dependencies**: `3rdpartylicenses.txt`, which every build leaves in `dist/bia` and goes inside the image.
- **Fonts**: Saira and JetBrains Mono (SIL Open Font License 1.1) and Material Symbols (Apache 2.0), in
  [`third-party-fonts.txt`](public/third-party-fonts.txt), also served by Bia at `/third-party-fonts.txt`.

Ory, Kratos, Hydra, Keto and Oathkeeper are names of their owner, used here only to say what Bia works with.

---

<p align="center">
  <img alt="" src="assets/logo-mark.svg" width="48"><br>
  <sub>Built with <a href="https://github.com/litline/design">Litline</a>. Bia is an independent project, not affiliated with Ory.</sub>
</p>
