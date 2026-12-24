import { getMe, getSession } from '@mocks/identity.mock';

import { BiaApiClient } from './bia-api-client.class';
import { BiaApiError } from './bia-api-error.class';

const BASE_URL = 'https://auth.test';

describe('BiaApiClient', () => {
    const fetchMock = vi.fn();
    const answer = (status: number, body?: object) =>
        fetchMock.mockResolvedValue(new Response(body && JSON.stringify(body), { status }));
    const lastRequest = () => fetchMock.mock.calls.at(-1)![0] as Request;

    beforeEach(() => {
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    describe('BiaApiClient errors', () => {
        it('should reject with the status and the reason', async () => {
            answer(409, { code: 'Conflict', message: 'Conflict', reason: 'Already exists' });

            const error = await new BiaApiClient(BASE_URL).me.get().catch((reason) => reason);

            expect(error).toBeInstanceOf(BiaApiError);
            expect(error).toMatchObject({ status: 409, reason: 'Already exists' });
        });

        it('should reject answers without body', async () => {
            answer(502);

            await expect(new BiaApiClient(BASE_URL).me.get()).rejects.toMatchObject({
                status: 502,
                reason: undefined,
            });
        });

        it('should tell when there is no session, only then', async () => {
            const onUnauthenticated = vi.fn();
            const client = new BiaApiClient(BASE_URL, { onUnauthenticated });

            answer(403, {});
            await client.admin.kratos.sessions.revoke('id').catch(() => undefined);
            expect(onUnauthenticated).not.toHaveBeenCalled();

            answer(401, {});
            await client.admin.kratos.sessions.revoke('id').catch(() => undefined);
            expect(onUnauthenticated).toHaveBeenCalledExactlyOnceWith('/api/admin/kratos/sessions/{sessionId}');
        });
    });

    describe('BiaApiClient session', () => {
        it('should let the browser send its cookie, also to another subdomain', async () => {
            answer(200, getMe());

            await expect(new BiaApiClient(BASE_URL).me.get()).resolves.toStrictEqual(getMe());

            expect(lastRequest().credentials).toBe('include');
            expect(lastRequest().headers.has('cookie')).toBe(false);
        });

        it('should send the cookie of the user from a server', async () => {
            answer(200, getMe());

            await new BiaApiClient(BASE_URL, { cookie: 'session=1' }).me.get();

            expect(lastRequest().headers.get('cookie')).toBe('session=1');
        });
    });

    describe('BiaApiClient requests', () => {
        const client = () => new BiaApiClient(BASE_URL);
        const create = { schemaId: 'default', traits: { email: 'ada@example.com' } };
        const update = { state: 'active' as const, traits: {} };
        const oauth2Client = { clientName: 'Portal', grantTypes: ['client_credentials' as const] };
        const key = { alg: 'RS256' as const, use: 'sig' as const };
        const issuer = {
            issuer: 'https://issuer.test',
            scope: ['read'],
            expiresAt: '2030-01-01T00:00:00Z',
            allowAnySubject: true,
            jwk: { kty: 'RSA' as const, kid: 'kid', alg: 'RS256', use: 'sig', n: 'n', e: 'AQAB' },
        };
        const tuple = { namespace: 'Group', object: 'devs', relation: 'members', subjectId: 'id' };
        const check = { ...tuple, maxDepth: 3 };

        it.each<[string, (client: BiaApiClient) => Promise<unknown>, object?]>([
            ['GET /health-check', (api) => api.healthCheck()],
            ['GET /api/me', (api) => api.me.get()],
            ['GET /api/me/sessions', (api) => api.me.sessions()],
            ['DELETE /api/me/sessions', (api) => api.me.revokeOtherSessions()],
            ['DELETE /api/me/sessions/id', (api) => api.me.revokeSession('id')],
            ['GET /api/self-service/login/id', (api) => api.selfService.flow('login', 'id')],
            ['GET /api/self-service-errors/a%2Fb', (api) => api.selfService.error('a/b')],
            ['GET /api/oauth2/login?challenge=a%2Bb', (api) => api.oauth2.login.get('a+b')],
            ['POST /api/oauth2/login/accept', (api) => api.oauth2.login.accept('c'), { challenge: 'c' }],
            ['POST /api/oauth2/login/reject', (api) => api.oauth2.login.reject('c'), { challenge: 'c' }],
            ['GET /api/oauth2/consent?challenge=c', (api) => api.oauth2.consent.get('c')],
            [
                'POST /api/oauth2/consent/accept',
                (api) => api.oauth2.consent.accept({ challenge: 'c', grantScope: ['openid'], remember: true }),
                { challenge: 'c', grantScope: ['openid'], remember: true },
            ],
            ['POST /api/oauth2/consent/reject', (api) => api.oauth2.consent.reject('c'), { challenge: 'c' }],
            ['GET /api/oauth2/logout?challenge=c', (api) => api.oauth2.logout.get('c')],
            ['POST /api/oauth2/logout/accept', (api) => api.oauth2.logout.accept('c'), { challenge: 'c' }],
            ['POST /api/oauth2/logout/reject', (api) => api.oauth2.logout.reject('c'), { challenge: 'c' }],
            ['GET /api/admin/kratos/identities', (api) => api.admin.kratos.identities.list()],
            [
                'GET /api/admin/kratos/identities?search=a%2Bb',
                (api) => api.admin.kratos.identities.list({ search: 'a+b', pageToken: undefined }),
            ],
            ['POST /api/admin/kratos/identities', (api) => api.admin.kratos.identities.create(create), create],
            ['GET /api/admin/kratos/identities/id', (api) => api.admin.kratos.identities.get('id')],
            ['PUT /api/admin/kratos/identities/id', (api) => api.admin.kratos.identities.update('id', update), update],
            ['DELETE /api/admin/kratos/identities/id', (api) => api.admin.kratos.identities.delete('id')],
            [
                'POST /api/admin/kratos/identities/id/recovery-code',
                (api) => api.admin.kratos.identities.createRecoveryCode('id'),
            ],
            ['GET /api/admin/kratos/identities/id/sessions', (api) => api.admin.kratos.identities.sessions('id')],
            [
                'DELETE /api/admin/kratos/identities/id/sessions',
                (api) => api.admin.kratos.identities.revokeSessions('id'),
            ],
            ['GET /api/admin/kratos/sessions', (api) => api.admin.kratos.sessions.list()],
            ['GET /api/admin/kratos/sessions?active=true', (api) => api.admin.kratos.sessions.list({ active: 'true' })],
            ['DELETE /api/admin/kratos/sessions/id', (api) => api.admin.kratos.sessions.revoke('id')],
            ['GET /api/admin/kratos/messages', (api) => api.admin.kratos.messages.list()],
            ['GET /api/admin/kratos/messages?status=sent', (api) => api.admin.kratos.messages.list({ status: 'sent' })],
            ['GET /api/admin/kratos/schemas', (api) => api.admin.kratos.schemas.list()],
            [
                'GET /api/admin/kratos/identities?ids=a&ids=b',
                (api) => api.admin.kratos.identities.list({ ids: ['a', 'b'] }),
            ],
            [
                'GET /api/admin/hydra/clients?clientName=Portal',
                (api) => api.admin.hydra.clients.list({ clientName: 'Portal' }),
            ],
            ['GET /api/admin/hydra/clients/a%2Fb', (api) => api.admin.hydra.clients.get('a/b')],
            ['POST /api/admin/hydra/clients', (api) => api.admin.hydra.clients.create(oauth2Client), oauth2Client],
            [
                'PUT /api/admin/hydra/clients/id',
                (api) => api.admin.hydra.clients.update('id', oauth2Client),
                oauth2Client,
            ],
            ['DELETE /api/admin/hydra/clients/id', (api) => api.admin.hydra.clients.delete('id')],
            ['POST /api/admin/hydra/clients/id/secret', (api) => api.admin.hydra.clients.rotateSecret('id')],
            ['DELETE /api/admin/hydra/clients/id/tokens', (api) => api.admin.hydra.clients.revokeTokens('id')],
            ['GET /api/admin/hydra/subjects/id/consents', (api) => api.admin.hydra.subjects.consents('id')],
            [
                'DELETE /api/admin/hydra/subjects/id/consents?clientId=app',
                (api) => api.admin.hydra.subjects.revokeConsents('id', 'app'),
            ],
            ['DELETE /api/admin/hydra/subjects/id/consents', (api) => api.admin.hydra.subjects.revokeConsents('id')],
            [
                'DELETE /api/admin/hydra/subjects/id/login-sessions',
                (api) => api.admin.hydra.subjects.revokeLoginSessions('id'),
            ],
            ['GET /api/admin/hydra/keys', (api) => api.admin.hydra.keys.list()],
            ['POST /api/admin/hydra/keys/set', (api) => api.admin.hydra.keys.create('set', key), key],
            ['DELETE /api/admin/hydra/keys/set/kid', (api) => api.admin.hydra.keys.delete('set', 'kid')],
            ['GET /api/admin/hydra/trusted-issuers', (api) => api.admin.hydra.trustedIssuers.list()],
            ['GET /api/admin/hydra/trusted-issuers/id', (api) => api.admin.hydra.trustedIssuers.get('id')],
            ['POST /api/admin/hydra/trusted-issuers', (api) => api.admin.hydra.trustedIssuers.create(issuer), issuer],
            ['DELETE /api/admin/hydra/trusted-issuers/id', (api) => api.admin.hydra.trustedIssuers.delete('id')],
            [
                'POST /api/admin/hydra/tokens/introspect',
                (api) => api.admin.hydra.tokens.introspect({ token: 't' }),
                { token: 't' },
            ],
            [
                'GET /api/admin/keto/relation-tuples?namespace=Group',
                (api) => api.admin.keto.relationTuples.list({ namespace: 'Group' }),
            ],
            ['POST /api/admin/keto/relation-tuples', (api) => api.admin.keto.relationTuples.create(tuple), tuple],
            [
                'PATCH /api/admin/keto/relation-tuples',
                (api) => api.admin.keto.relationTuples.patch([{ action: 'insert', tuple }]),
                [{ action: 'insert', tuple }],
            ],
            [
                'PATCH /api/admin/keto/relation-tuples',
                (api) => api.admin.keto.relationTuples.delete(tuple),
                [{ action: 'delete', tuple }],
            ],
            ['POST /api/admin/keto/check', (api) => api.admin.keto.check(check), check],
            ['POST /api/admin/keto/check/batch', (api) => api.admin.keto.checkBatch([check]), [check]],
            ['GET /api/admin/keto/graph', (api) => api.admin.keto.graph()],
            [
                'GET /api/admin/keto/graph?namespace=Group&object=devs',
                (api) => api.admin.keto.graph({ namespace: 'Group', object: 'devs' }),
            ],
            [
                'GET /api/admin/keto/expand?namespace=Group&object=devs&relation=members',
                (api) => api.admin.keto.expand({ namespace: 'Group', object: 'devs', relation: 'members' }),
            ],
            ['GET /api/admin/keto/namespaces', (api) => api.admin.keto.namespaces()],
        ])('should call %s', async (expected, call, body) => {
            answer(200, { data: [getSession()] });

            await expect(call(client())).resolves.toStrictEqual({ data: [getSession()] });

            const { method, url } = lastRequest();
            expect(`${method} ${url.replace(BASE_URL, '')}`).toBe(expected);
            if (body) {
                await expect(lastRequest().json()).resolves.toStrictEqual(body);
            }
        });

        it('should resolve answers without content', async () => {
            answer(204);

            await expect(client().admin.kratos.identities.delete('id')).resolves.toBeUndefined();
        });
    });
});
