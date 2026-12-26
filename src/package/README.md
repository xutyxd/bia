<p align="center">
  <a href="https://github.com/litline/bia"><img alt="Bia: self-service UI for Ory Kratos, Hydra and Keto" src="https://raw.githubusercontent.com/litline/bia/main/assets/social-preview.png" width="640"></a>
</p>

# @litline/bia

Typed client of the API of [Bia](https://github.com/litline/bia), the self-service UI and admin console for Ory Kratos, Hydra and Keto. Plain TypeScript over `fetch`: it works in the browser and in Node, with any framework.

```bash
npm install @litline/bia
```

```ts
import { BiaApiClient, BiaApiError } from '@litline/bia';

const auth = new BiaApiClient('https://auth.example.com', {
    onUnauthenticated: () => location.assign('https://auth.example.com/login'),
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
| `admin.keto`   | `relationTuples` (`list`, `create`, `patch`, `delete`), `check`, `checkBatch`, `graph`, `expand`, `namespaces`                                                                                                                                                                |
| (root)         | `healthCheck`                                                                                                                                                                                                                                                                 |

- **From the browser** the session cookie goes on its own. The origin of the frontend has to be in `ALLOWED_ORIGINS`.
- **From a server** (SSR) pass the cookies of the user's request: `new BiaApiClient(url, { cookie })`.
- Every call rejects with `BiaApiError` (`status`, `reason`) when the answer is not a 2xx.

## License

[MIT](https://github.com/litline/bia/blob/main/LICENSE)
