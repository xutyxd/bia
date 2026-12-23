/**
 * Makes an identity administrator of this app in Keto, following namespaces.keto.ts:
 *   Application:<app>#app.configure -> Role:<app>-admin -> User
 *
 *   npm run ory:grant-admin -- user@example.com
 *
 * Uses the admin API of Kratos and the write API of Keto, both private: locally the ones of docker-compose,
 * in the cluster through `kubectl port-forward` (see docs/deploy.md).
 */
const kratosAdminUrl = process.env.KRATOS_ADMIN_URL || 'http://localhost:4434';
const ketoWriteUrl = process.env.KETO_WRITE_URL || 'http://localhost:4467';
const application = process.env.KETO_APPLICATION || 'bia';
const role = `${application}-admin`;

const [identifier] = process.argv.slice(2);

if (!identifier) {
    console.error('Usage: npm run ory:grant-admin -- <email or username>');
    process.exit(1);
}

async function call(url, options) {
    const response = await fetch(url, options);

    if (!response.ok) {
        throw new Error(`${options?.method || 'GET'} ${url}: ${response.status} ${await response.text()}`);
    }

    return response.json();
}

const createRelation = (relation) =>
    call(`${ketoWriteUrl}/admin/relation-tuples`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(relation),
    });

const params = new URLSearchParams({ credentials_identifier: identifier });
const [identity] = await call(`${kratosAdminUrl}/admin/identities?${params}`);

if (!identity) {
    console.error(`No identity found for "${identifier}"`);
    process.exit(1);
}

await createRelation({
    namespace: 'Application',
    object: application,
    relation: 'app.configure',
    subject_set: { namespace: 'Role', object: role, relation: '' },
});
await createRelation({ namespace: 'Role', object: role, relation: 'members_user', subject_id: identity.id });

console.log(`${identifier} (${identity.id}) can administrate ${application}`);
