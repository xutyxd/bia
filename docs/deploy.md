# Deploy

[← Bia](../README.md) · [Architecture](architecture.md) · [Development](development.md) · **Deploy** · [Logs](logs.md)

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
| `LOG_LEVEL`            | `info`                                         | default. `info`, `warn` or `error`: see [Logs](logs.md)                            |
| `LOG_FORMAT`           | `json`                                         | default. `text` for a terminal                                                     |
| `CLIENT_IP_HEADER`     | none (the one of the connection)               | `cf-connecting-ip`, set by Cloudflare: address of the user in the audit            |
| `AUDIT_PERSONAL_DATA`  | `true`                                         | default. `false` leaves email, address and browser out of the audit                |
| `APP_VERSION`          | none                                           | set by the image: the version of the release, shown in the footer and in `/health-check` |
| `APP_REVISION`         | none                                           | set by the image: the commit it was built from, in `/health-check`                 |

It has no secrets.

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
4. **More sign-in methods** (optional; today the cluster only has password): enable them in `identity/kratos/helmrelease.yaml` (`selfservice.methods`, as in `ory/kratos.yml`; `passkey` and `webauthn` with `rp.id: ${BASE_DOMAIN}` and `rp.origins: [https://auth.${BASE_DOMAIN}]`) and add their credentials to `identity/kratos/identity.schema.json` (see [Sign-in methods](architecture.md#sign-in-methods); `ory/identity.schema.json` is the same schema with them). With `totp`, `webauthn` or `lookup_secret`, `session.whoami.required_aal: highest_available` and `settings.required_aal: highest_available` ask for the second factor to those who have one.
5. **The first administrator**, once it has an account:

    ```bash
    kubectl -n identity port-forward svc/kratos-admin 4434:80
    kubectl -n identity port-forward svc/keto-read 4466:80
    kubectl -n identity port-forward svc/keto-write 4467:80
    npm run ory:grant-admin -- user@example.com
    ```

    `keto-write` only accepts pods with `keto-write-access: "true"`; a port-forward reaches the pod through the kubelet, which NetworkPolicies usually do not filter.
