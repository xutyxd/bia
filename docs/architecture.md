# Architecture

[← Bia](../README.md) · **Architecture** · [Development](development.md) · [Deploy](deploy.md) · [Logs](logs.md)

What each screen does, how a request travels and the rules behind it.

## Screens

- **Self-service** (`/login`, `/registration`, `/recovery`, `/verification`, `/settings`, `/error`, `/logout`): the screens Kratos has configured as `ui_url`. Their forms work without JavaScript (passkeys and security keys need it).
- **Account** (`/settings`): the console of the user. Security and sessions (password, authenticator app, backup codes, security keys, linked accounts and the devices with an open session, which can be closed), profile data and passkeys.
- **Administration** (`/admin`), one section per service of Ory:
  - **Kratos** (`/admin/kratos`): identities (search, create, edit, deactivate, delete, recovery code), sessions (list, revoke) and messages sent by Kratos. The detail of an identity also shows its connected applications (Hydra consents) and its direct permissions (Keto tuples).
  - **Hydra** (`/admin/hydra`): OAuth2 clients (filter, create, edit, rotate secret, revoke tokens, delete), consents of a subject (revoke one or all, close its OAuth2 login session), signing keys (rotate, delete, public JSON), trusted JWT issuers and token introspection.
  - **Keto** (`/admin/keto`): a live graph of every relation, where tuples are cables that can be plugged, unplugged and moved, with the permissions Keto gives to whoever is selected (administrators also see the areas of Bia no tuple names yet, ready to be plugged); relation tuples (combinable filters, create with subject id or subject set, batch changes, delete), permission check with its time, expand tree and the namespaces of the OPL, which feed every dropdown.
  - **Access** (`/admin/access`): who can use each area of this administration, in words and without tuples. Every area is there, also the ones nobody has. See [Permissions of the administration](#permissions-of-the-administration).
  - Ids of identities that Hydra (subject) and Keto (subject id) show are resolved to their email, with a link to the identity.
- **OAuth2 provider** (`/oauth2/login`, `/oauth2/consent`, `/oauth2/logout`, `/oauth2/registration`): the screens Hydra has configured as `urls.*`, so OAuth2 clients registered in Hydra can complete the `authorization_code` flow with the accounts of Kratos.
- **Client** (`@litline/bia`): the API as a TypeScript package, for this app and any other frontend.
- **Languages**: Spanish (default) and English. The selector of the top bar keeps the choice in a cookie; without it, the `Accept-Language` of the browser decides.
- **Guides** ([litline.github.io/bia](https://litline.github.io/bia/), in Spanish; [`en/`](https://litline.github.io/bia/en/), in English): how to run Kratos, Hydra, Keto and Oathkeeper with Bia, task by task, for any installation.

Not covered yet by the application: Oathkeeper.

## Sign-in methods

The screens render whatever methods Kratos offers, each with its place in the design:

| Method                          | Kratos (`selfservice.methods`) | On the screens                                                                                  |
| ------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------- |
| Password                        | `password`                     | Main button of the login; card `KEY-02` in the console                                          |
| Code by email                   | `code`                         | "Send me a code" next to the password; registration and recovery in two steps (`STEP 01/02`)    |
| Passkeys                        | `passkey`                      | Button that runs the script of Kratos (`webauthn.js`), autofill in the identifier; tab Passkeys |
| Security keys (FIDO2)           | `webauthn`                     | Second factor; card `KEY-03` with the registered keys                                           |
| Authenticator app (TOTP)        | `totp`                         | Second factor; card `MFA-01` with the QR and the secret (hidden, with copy)                     |
| Backup codes                    | `lookup_secret`                | Second factor; card `REC-02`, codes in a well with copy, used ones struck through               |
| Social sign in (OIDC)           | `oidc`                         | One keycap per provider under the form; card `SSO-01` to link and unlink                        |
| Profile (two-step registration) | `profile`                      | Step 1 of the registration asks for the traits, step 2 for the credentials                      |

`ory/kratos.yml` enables all of them but OIDC (there is a commented GitHub example). Kratos does not allow the code as passwordless and as second factor at the same time: the local one uses it as passwordless.

Each method needs its credential in the identity schema (`ory/identity.schema.json`): `webauthn.identifier`, `passkey.display_name`, `totp.account_name` and `code.identifier` on the email trait. In the cluster the schema only has the password: see [Deploy](deploy.md#deploy).

## How it works

```
browser ──GET /login──────────────▶ BFF ──303──▶ Kratos starts a flow ──▶ /login?flow=<id>
browser ──GET /login?flow=<id>────▶ BFF reads the flow and renders its form
browser ──POST form───────────────▶ Kratos (passwords never go through the BFF)
browser ──/api/admin/*────────────▶ BFF: origin → session (Kratos) → permission of the route (Keto) → /kratos, /hydra or /keto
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
- **Logout** (`/oauth2/sessions/logout` of Hydra) is confirmed by the user, so no page can log anybody out by surprise. A client with `skip_logout_consent` skips it when it brings an ID token of that same user (`id_token_hint`). Accepting it also closes the session of Kratos of the browser.
- **Requests already answered** (back button): Hydra answers 410 with where to go, and the BFF follows it.
- **Registration** (`prompt=registration`): `/oauth2/registration` sends to the registration of Kratos, which comes back to the login.
- Accepting and rejecting go through `/api/oauth2`, with the same `Origin` check as `/api/me`.

## Rules

- **Forms are whatever Kratos sends**: a new trait or method shows up without code (see [Sign-in methods](#sign-in-methods)). Texts are translated by message id in `src/ssr/app/i18n/es.json`, falling back to the text of Kratos.
- **Administrators** have the permission `configure` on `Application:bia` in Keto. It is checked on every request; if Keto does not answer, nobody gets in.
- **Areas** can be granted apart, to who is not an administrator: `read` (view), `update` (manage) and `share` (give it to others) on `Resource:bia/<area>`, from `/admin/access` or with tuples. See [Permissions of the administration](#permissions-of-the-administration).
- **CSRF**: the session cookie is shared by every subdomain, so `/api/admin` and `/api/me` only accept changes whose `Origin` is `PUBLIC_URL` or one of `ALLOWED_ORIGINS`. An allowed origin can do whatever its user can, administration included: add only our own frontends.
- **One-time codes** sent to users are never shown: the body of the messages is left out and the codes of the subject are masked.
- An administrator can not deactivate or delete itself.
- **Secrets of OAuth2 clients** are shown once, when the client is created or its secret rotated: Hydra only keeps a hash. Private parts of keys (`d`, `p`, `q`…) never leave the BFF.
- **Clients managed by hydra-maester** (`OAuth2Client` resources of the cluster) can be edited here, but the operator writes them back from their manifest: change them there.
- **Tokens** are revoked per client (all of its tokens) or per consent (those of a subject and an application). Hydra has no admin endpoint to revoke a single token.
- **Namespaces** are read from the OPL file Keto loads (`KETO_NAMESPACES_FILE`): relations, the types each one accepts and the permissions. Without it the screens still work, with free text instead of dropdowns.

## Permissions of the administration

`Application:bia#configure` gives everything. The rest is granted by area, with the namespace `Resource` that the model already has:

| Object                         | `read` (view)                                     | `update` (manage)                                               |
| ------------------------------ | ------------------------------------------------- | --------------------------------------------------------------- |
| `Resource:bia/identities`      | Search and open identities, their schemas         | Create, edit, deactivate and delete                             |
| `Resource:bia/sessions`        | Sessions, also those of an identity               | Revoke                                                          |
| `Resource:bia/messages`        | Messages sent by Kratos                           | -                                                               |
| `Resource:bia/clients`         | OAuth2 clients                                    | Create, edit, delete, rotate the secret and revoke their tokens |
| `Resource:bia/consents`        | Consents of a subject                             | Revoke them and close its sessions of Hydra                     |
| `Resource:bia/keys`            | Public part of the signing keys                   | Rotate and delete                                               |
| `Resource:bia/trusted-issuers` | Trusted JWT issuers                               | Create and delete                                               |
| `Resource:bia/tokens`          | Introspect a token                                | -                                                               |
| `Resource:bia/tuples`          | Graph, tuples, permission check, tree, namespaces | -                                                               |

```
Resource:bia/clients#viewers_user@<identity id>        one person views the clients
Resource:bia/clients#owners_user@<identity id>         one person manages them and decides who else does
Resource:bia/identities#editors_group@Group:support#   a group manages the identities
Resource:bia/clients#parents@Resource:bia#             the area inherits what is given on Resource:bia
Resource:bia/sessions#editors_role@Role:bia/support#   what a profile gives
Role:bia/support#members_user@<identity id>            who has the profile
```

`/admin/access` writes these tuples:

| Who                                     | What it can do there                                                                   |
| --------------------------------------- | -------------------------------------------------------------------------------------- |
| Administrators                          | Everything: any level of any area, profiles, and naming who is responsible for an area |
| Responsible for an area (`share` on it) | Only sees its areas. Gives and takes away viewing and managing them, person by person  |

- **Levels** include each other: view (`viewers_*`), manage (`editors_*`) and responsible (`owners_*`). The permission in the API is `<area>:view`, `<area>:manage` and `<area>:grant`. `share` is not inherited from `Resource:bia`.
- **Profiles** are the roles `Role:bia/<profile>`: a set of areas with a name. Keto only stores tuples, so a profile exists while it gives something. Deleting it deletes every tuple that names it.
- **Who is not an administrator** is checked tuple by tuple: only `viewers_user` and `editors_user` of its areas, and all the changes of a request or none.
- **Searching people** there answers only id and email or username, and does not need `identities:view`. Whoever is responsible for an area can therefore find out who has an account.
- Groups, other roles and `parents` are shown but changed in their tuples.

- `bia` is `KETO_APPLICATION`. Whoever manages an area can view it. Areas only inherit from `Resource:bia` with their tuple `parents`, one per area.
- **Only for administrators**: writing tuples by hand (it would be enough to give oneself any permission), profiles, naming who is responsible for an area and creating recovery codes (they open any account).
- **Nobody edits or deletes an identity that can do more than itself in Bia** (403). Bia only knows its own permissions: whoever manages identities can change the email of an account and recover it, and with it whatever it can do in **other** applications. Grant it as a position of trust.
- `clients`, `keys` and `trusted-issuers` do not open the administration, but they do affect the applications that trust Hydra: a client can skip the consent, and a trusted issuer can ask for tokens of other users.
- **In the code**, each route says its `permission`, or several when any of them is enough (`IHTTPRoute`), and `AdminController` checks it. A route that does not say it is only for administrators. `GET /api/me` answers the list, and the screens use it (`MeService.can`) to hide what is not allowed.

## Try OAuth2 locally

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

## Design

The screens are built with [`@litline/design`](https://github.com/litline/design): its tokens, fonts and theme come from `angular.json > styles`, and the color of Bia (green) from the class `ll-app-bia` of `index.html`. Its rule is that **color is a signal**: a lit line is active or moving, a spark is the state of something, ink is what is chosen or the main action, and the dark glass holds live data. Anything else, such as scopes, audiences or permissions, has no color.

- **The door** (`self-service-layout` and `app-gate`): the screens without a session, with the logo on one side and what they say on the other. The logo takes the state of the screen: its core turns red with an error and moves while something is sent.
- **Account**: what protects the account at a glance, next to a section per method with its state, and where it is signed in.
- **Administration** (`admin-layout`): a menu with the three services, lists and forms. The line of the menu goes from one screen to the next with a view transition.
- **Graph**: drawn in glass, dark by day and by night. Blue is who, orange is through what and green is over what; a light travels along the lines of what is selected.
- **Motion** always says something (it arrives, it is sent, it is new) and stops with `prefers-reduced-motion`.
- Light, dark or the one of the system (`bia-theme` in `localStorage`).

The texts of the Litline components (paginator, password toggle, copy…) are translated with the rest (`ll.*`), in `common/i18n/ll-intl.provider.ts`.

## Translations

`src/ssr/app/i18n/es.json` and `en.json`, loaded with Transloco. The language comes from the cookie `bia-lang` (set by `?lang=` on any screen), then from `Accept-Language`, then Spanish; it is chosen on the server, so the HTML already comes translated. Every flow starts in Kratos with that language in its address (`/self-service/<flow>/browser?lang=es`): Kratos ignores it, but its email templates can read it from `.RequestURL`.

- **Messages of Kratos** are translated by id (`kratos.<id>`) only in Spanish: in English the screens show the text Kratos sends, with its values.
- Both files must have the same keys and placeholders: `translations.spec.ts` checks it.
