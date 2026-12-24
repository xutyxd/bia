import { EventEmitter, once } from 'node:events';
import { request as httpRequest } from 'node:http';

import { getCurrentSession } from '@mocks/auth-service.mock';
import { getLoggerService } from '@mocks/logger-service.mock';

import { HTTPServer } from '../../http-server/classes/http-server.class';
import {
    ConflictHTTPResponse,
    ForbiddenHTTPResponse,
    NoContentHTTPResponse,
    UnauthenticatedHTTPResponse,
} from '../../http-server/classes/responses';
import { EHTTPMethod } from '../../http-server/enums/http-method.enum';
import { IHTTPController, IHTTPRoute } from '../../http-server/interfaces';

import { audit } from '../functions/audit.function';

import { AuditTrail } from './audit-trail.service';

describe('AuditTrail', () => {
    const logger = getLoggerService();
    const events = () => vi.mocked(logger.audit).mock.calls;
    let server: HTTPServer | undefined;

    /** /api/users/:identityId with one route, behind a middleware that needs the header `user` */
    async function start(action: IHTTPRoute['action'], route: Partial<IHTTPRoute> = {}, environment = {}) {
        const child: IHTTPController = {
            path: '/:identityId',
            routes: [{ method: EHTTPMethod.DELETE, path: '', audit: 'identity.delete', action, ...route }],
        };
        const controller: IHTTPController = {
            path: '/api',
            routes: [],
            middlewares: {
                before: [
                    {
                        handle: (request, response, next) => {
                            if (!request.headers['user']) {
                                new UnauthenticatedHTTPResponse().reply(response);
                                return;
                            }

                            response.locals['session'] = getCurrentSession();
                            next();
                        },
                    },
                ],
            },
            subControllers: [{ path: '/users', routes: [], subControllers: [child] }],
        };

        server = new HTTPServer(0);
        server.controller.add(new AuditTrail(logger, { auditPersonalData: true, ...environment }).for(controller));
        server.controller.add(controller);
        server.start();
    }

    const call = (headers: Record<string, string> = { user: 'ada', 'user-agent': 'Firefox' }, method = 'DELETE') =>
        fetch(`http://localhost:${server?.port}/api/users/42?token=secret`, { method, headers });

    afterEach(async () => {
        await server?.close();
        server = undefined;
    });

    it('should write who did what, to whom and from where', async () => {
        await start((_request, response) => new NoContentHTTPResponse().reply(response));
        await call();

        expect(events()).toStrictEqual([
            [
                'identity.delete success',
                {
                    action: 'identity.delete',
                    outcome: 'success',
                    status: 204,
                    actor_id: 'identity-id',
                    actor_session_id: 'session-id',
                    actor_email: 'ada@example.com',
                    ip: expect.stringMatching(/^(127\.0\.0\.1|::1)$/),
                    user_agent: 'Firefox',
                    method: 'DELETE',
                    path: '/api/users/42',
                    target_identity_id: '42',
                },
            ],
        ]);
    });

    it('should write what the middlewares reject, before knowing who it is', async () => {
        const action = vi.fn();
        await start(action);
        await call({});

        expect(action).not.toHaveBeenCalled();
        expect(events()).toHaveLength(1);
        expect(events()[0]).toMatchObject([
            'identity.delete denied',
            { status: 401, actor_id: undefined, target_identity_id: '42', error_code: 'UNAUTHORIZED' },
        ]);
    });

    it.each([
        [new ForbiddenHTTPResponse('No'), 'denied', 'FORBIDDEN'],
        [new ConflictHTTPResponse('No'), 'failure', 'CONFLICT'],
    ])('should write why it was not done (%#)', async (reply, outcome, code) => {
        await start((_request, response) => reply.reply(response));
        await call();

        expect(events()[0][1]).toMatchObject({ outcome, error_code: code, reason: 'No' });
    });

    it('should not write personal data when it is not wanted', async () => {
        await start((_request, response) => new ConflictHTTPResponse('ada@example.com exists').reply(response), {}, {
            auditPersonalData: false,
        });
        await call();

        const [, event] = events()[0];

        expect(event).toMatchObject({ actor_id: 'identity-id', error_code: 'CONFLICT' });
        expect(JSON.stringify(event)).not.toMatch(/ada@|Firefox|127\.0\.0\.1|::1/);
    });

    it('should write a line for each thing that was done', async () => {
        await start((_request, response) => {
            audit(response, { action: 'tuple.create', tuple_object: 'a' }, { action: 'tuple.delete', tuple_object: 'b' });
            new NoContentHTTPResponse().reply(response);
        });
        await call();

        expect(events().map(([message]) => message)).toStrictEqual(['tuple.create success', 'tuple.delete success']);
        expect(events()[1][1]).toMatchObject({ action: 'tuple.delete', tuple_object: 'b', actor_id: 'identity-id' });
    });

    it('should write nothing when nothing was done', async () => {
        await start((_request, response) => {
            audit(response);
            new NoContentHTTPResponse().reply(response);
        });
        await call();

        expect(events()).toHaveLength(0);
    });

    it('should ignore the routes without audit', async () => {
        await start((_request, response) => new NoContentHTTPResponse().reply(response), { audit: undefined });
        await call();

        expect(events()).toHaveLength(0);
    });

    it('should write what was done although nobody waited for the answer', async () => {
        const signals = new EventEmitter();
        const started = once(signals, 'started');
        const done = once(signals, 'done');

        await start(async (request, response) => {
            signals.emit('started');
            await once(request.socket, 'close');
            new NoContentHTTPResponse().reply(response);
            signals.emit('done');
        });

        const aborted = httpRequest({
            port: server?.port,
            path: '/api/users/42',
            method: 'DELETE',
            headers: { user: 'ada' },
        });
        aborted.on('error', () => undefined);
        aborted.end();
        await started;
        aborted.destroy();
        await done;

        expect(events()[0][0]).toBe('identity.delete success');
    });
});
