# Logs and audit

[← Bia](../README.md) · [Architecture](architecture.md) · [Development](development.md) · [Deploy](deploy.md) · **Logs**

What Bia writes, and how to know who did what.

## Format

One line of JSON per event in stdout, which is what Loki (Alloy, Promtail), VictoriaLogs (vlagent), Fluent Bit and the rest read without configuration. Fields are flat, so they have the same name in all of them.

| Field                | What it is                                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `time`               | ISO 8601, in UTC                                                                                                    |
| `level`              | `info`, `warn` or `error`                                                                                           |
| `msg`                | What happened                                                                                                       |
| `log_type`           | `audit`: someone did something. `app`: Bia itself (start, errors)                                                   |
| `service`, `version` | `bia` and its release                                                                                               |
| `request_id`         | The same in every line of a request. It is the `X-Request-Id` of the proxy or a new one, and goes back in the answer |
| `error_*`            | Name, message, cause and stack of an error                                                                          |
| `upstream_*`         | Status and address of the answer of Ory that caused it                                                              |

Passwords never reach Bia, and what does is not written: neither tokens, secrets, recovery codes, OAuth2 challenges nor the query of any address.

## Audit

Written when it is known how the action ended, whatever `LOG_LEVEL` says:

```json
{"time":"2026-12-24T17:52:18.054Z","level":"info","msg":"identity.update success","log_type":"audit","service":"bia","version":"1.4.0","request_id":"77142494-f3f5-49fb-b3df-c7a24d2e2f90","action":"identity.update","outcome":"success","status":200,"actor_id":"3aeac147-09ce-4d9f-92ee-4f38dd457638","actor_email":"ada@example.com","actor_session_id":"8c64ba27-0aad-414e-97d1-39e3d2bc594c","ip":"203.0.113.7","user_agent":"Mozilla/5.0","method":"PUT","path":"/api/admin/kratos/identities/1b07ee21-17c9-41fe-9dfc-d746e3d01b70","target_identity_id":"1b07ee21-17c9-41fe-9dfc-d746e3d01b70","state":"active","changed":"email"}
```

| Field                                                           | What it is                                                                                                  |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `action`                                                        | What was done: see below                                                                                    |
| `outcome`                                                       | `success`, `denied` (no session, no permission, another origin) or `failure`. `status` is the HTTP code     |
| `error_code`, `reason`                                          | Why it was not done                                                                                         |
| `actor_id`, `actor_email`                                       | Who. Missing when the request had no valid session                                                          |
| `actor_session_id`                                              | Session of Kratos it was done with                                                                          |
| `ip`, `user_agent`                                              | From where                                                                                                  |
| `target_*`                                                      | To what: `identity_id`, `client_id`, `session_id`, `key_set`, `key_id` and `issuer_id`                      |
| `tuple_namespace`, `tuple_object`, `tuple_relation`, `tuple_subject` | The permission given or taken away                                                                     |
| `changed`                                                       | Names of the fields that changed, without their values                                                      |

| Area                 | Actions                                                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Identities           | `identity.view`, `identity.create`, `identity.update`, `identity.delete`, `identity.recovery_code`                     |
| Sessions             | `session.list`, `session.revoke`, `session.revoke_all` (those of an identity)                                          |
| Messages             | `message.list`                                                                                                         |
| OAuth2 clients       | `client.create`, `client.update`, `client.delete`, `client.rotate_secret`, `client.revoke_tokens`                      |
| Consents             | `consent.revoke`, `login_session.revoke`                                                                               |
| Keys and issuers     | `key.create`, `key.delete`, `trusted_issuer.create`, `trusted_issuer.delete`                                           |
| Tokens               | `token.introspect`                                                                                                     |
| Permissions          | `tuple.create`, `tuple.delete`. A batch writes one line per tuple, and `tuple.patch` if it is rejected before reading it. `/admin/access` writes the same lines, and `access.update` if it is rejected before knowing the tuples |
| OAuth2 provider      | `oauth2.login.accept`, `oauth2.consent.accept`, `oauth2.logout.accept`, and their `.reject`                            |
| Account of the user  | `my_session.revoke`, `my_session.revoke_others`                                                                        |

Everything that changes something is there, and the reads of sensitive data. The other lists and searches are not. A new route says it with `audit` ([`IHTTPRoute`](../src/server/crosscutting/http-server/interfaces/http-route.interface.ts)), and a test fails if one that changes something forgets it.

## Configuration

| Variable              | Default | What it does                                                                                                      |
| --------------------- | ------- | ----------------------------------------------------------------------------------------------------------------- |
| `LOG_LEVEL`           | `info`  | Least important level written: `info`, `warn` or `error`. The audit is always written                             |
| `LOG_FORMAT`          | `json`  | `text` is easier to read in a terminal                                                                            |
| `CLIENT_IP_HEADER`    | none    | Header where your proxy leaves the address of the user: `x-forwarded-for`, `x-real-ip`, `cf-connecting-ip`...      |
| `AUDIT_PERSONAL_DATA` | `true`  | `false` leaves out `actor_email`, `ip`, `user_agent` and `reason`. Ids stay                                        |

Behind a proxy, without `CLIENT_IP_HEADER` the `ip` is the one of the proxy. Set it only to a header the proxy always overwrites, because otherwise anyone can send it. Of a list like `X-Forwarded-For`, the last address counts: the one the nearest proxy added.

Emails and addresses are personal data: they last as long as your logs. Whoever can write in stdout or delete in the storage can change the history: if you need a proof, keep a copy where it can not be modified.

## Logins, registrations and passwords

The browser sends them straight to Kratos, so Kratos is who writes them. With `LOG_FORMAT=json` in Kratos they are also JSON (without it, `key=value`):

| `msg` of Kratos                                                                   | What it has                                            |
| --------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `Identity authenticated successfully and was issued an Ory Kratos Session Cookie.` | `identity_id` and `session_id`                         |
| `Encountered self-service login error.`                                           | `error` and the flow, but not which account it was for |

`identity_id` and `session_id` of Kratos are `actor_id` and `actor_session_id` in Bia: with them, a login is followed to everything done with it.

## Queries

VictoriaLogs (LogsQL):

```
# Everything one person did
log_type:=audit actor_email:="ada@example.com"
# Everything done to one identity
log_type:=audit target_identity_id:="1b07ee21-17c9-41fe-9dfc-d746e3d01b70"
# Who made someone administrator of Bia
action:="tuple.create" outcome:="success" tuple_object:="bia-admin"
# Who tries what they can not
log_type:=audit outcome:="denied" | stats by (actor_email, ip, action) count() attempts
```

Loki (LogQL), with the label your collector gives to the container:

```
{container="bia"} | json | log_type="audit" | actor_email="ada@example.com"
sum by (action) (count_over_time({container="bia"} | json | log_type="audit" | outcome="denied" [1h]))
```

Do not turn ids, emails or addresses into labels of Loki: each value is a new stream.
