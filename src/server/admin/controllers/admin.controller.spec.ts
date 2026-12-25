import { IAccessController } from '../../access';
import { IHTTPController, IHTTPMiddleware } from '../../crosscutting/http-server/interfaces';

import { HTTPServer } from '../../crosscutting/http-server/classes/http-server.class';
import { EHTTPMethod } from '../../crosscutting/http-server/enums/http-method.enum';

import { IHydraController } from '../../hydra';
import { IKetoController } from '../../keto';
import { IKratosController } from '../../kratos';

import { AdminController } from './admin.controller';

function getController(path: string): IHTTPController {
    return { path, routes: [{ method: EHTTPMethod.GET, path: '', action: (_req, res) => res.send({ path }) }] };
}

function getMiddleware(calls: string[], name: string, stop = false): IHTTPMiddleware {
    return {
        handle: (_request, response, next) => {
            calls.push(name);

            if (stop) {
                response.status(403).send({});
                return;
            }

            next();
        },
    };
}

describe('AdminController', () => {
    let server: HTTPServer;

    const start = (...[origin, session, permission]: IHTTPMiddleware[]) => {
        server = new HTTPServer();
        server.controller.add(
            new AdminController(
                origin,
                session,
                { for: () => permission },
                getController('/kratos') as IKratosController,
                getController('/hydra') as IHydraController,
                getController('/keto') as IKetoController,
                getController('/access') as IAccessController,
            ),
        );
        server.start();
    };

    afterEach(async () => {
        await server.close();
    });

    describe('AdminController instance', () => {
        it.each(['kratos', 'hydra', 'keto', 'access'])('should protect %s with a permission', async (path) => {
            const calls: string[] = [];
            start(getMiddleware(calls, 'origin'), getMiddleware(calls, 'session'), getMiddleware(calls, 'permission', true));

            const response = await fetch(`http://localhost:${server.port}/api/admin/${path}`);

            expect(response.status).toBe(403);
            expect(calls).toStrictEqual(['origin', 'session', 'permission']);
        });

        it('should reach the controllers when every check passes', async () => {
            start(getMiddleware([], 'origin'), getMiddleware([], 'session'), getMiddleware([], 'permission'));

            const response = await fetch(`http://localhost:${server.port}/api/admin/hydra`);

            await expect(response.json()).resolves.toStrictEqual({ path: '/hydra' });
        });
    });
});
