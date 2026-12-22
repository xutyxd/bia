import { NextFunction, Request, response, Response } from 'express';

import { HTTPServer } from './http-server.class';

import { IHTTPController } from '../interfaces/http-controller.interface';
import { IHTTPMiddleware } from '../interfaces/http-middleware.interface';

import { EHTTPMethod } from '../enums/http-method.enum';

function makeServer(port = 0) {
    return new HTTPServer(port);
}

function makeController(overrides: Partial<IHTTPController> = {}): IHTTPController {
    return {
        path: '/base',
        routes: [
            {
                method: EHTTPMethod.GET,
                path: '/resource',
                action: vi.fn(),
            },
        ],
        ...overrides,
    };
}

function makeMiddleware(handle?: IHTTPMiddleware['handle']): IHTTPMiddleware {
    const defaultMiddleware: IHTTPMiddleware['handle'] = (request, response, next) => next();
    return { handle: vi.fn(handle ?? defaultMiddleware) };
}

function makeRequest(server: HTTPServer, path: string) {
    const { port } = server;

    return fetch(`http://localhost:${port}/${path}`);
}

describe('HTTPServer', () => {
    describe('HTTPServer instance', () => {
        it('should create an instance', () => {
            const server = new HTTPServer(4000);
            expect(server).toBeInstanceOf(HTTPServer);
        });

        it('should expose the express app', () => {
            const server = new HTTPServer(4000);
            expect(server.app).toBeDefined();
        });

        it('should use the provided port', () => {
            const server = new HTTPServer(3000);
            expect(server.port).toBe(3000);
        });
    });

    describe('HTTPServer controller.add', () => {
        let server: HTTPServer;

        beforeEach(() => {
            server = makeServer();

            server.start();
        });

        afterEach(async () => {
            await server.close();
        });

        it('should register the route on the router', () => {
            const routerSpy = vi.spyOn(server['router'], 'use');
            const controller = makeController();

            server.controller.add(controller);

            expect(routerSpy).toHaveBeenCalledOnce();
        });

        it('should build server with a controller with defined path', async () => {
            const controller = makeController({
                path: '/api',
                routes: [{ method: EHTTPMethod.GET, path: '/items', action: (_, res) => res.send({ item: 1 }) }],
            });
            // Add server
            server.controller.add(controller);
            // Get response
            const response = await makeRequest(server, 'api/items');
            // Get JSON
            const json = await response.json();
            expect(json).toStrictEqual({ item: 1 });
        });

        it('should build server with a controller with empty path', async () => {
            const controller = makeController({
                path: '/api',
                routes: [{ method: EHTTPMethod.GET, path: '', action: (_, res) => res.send({ item: 1 }) }],
            });
            // Add controller
            server.controller.add(controller);
            // Get response
            const response = await makeRequest(server, 'api');
            // Get JSON
            const json = await response.json();
            expect(json).toStrictEqual({ item: 1 });
        });

        it('should add middleware and stop action on controller level', async () => {
            const action = vi.fn((_, res) => res.send({ response: 1 }));
            const before = makeMiddleware((request, response) => response.send({ error: 1 }));
            const controller = makeController({
                path: '/api',
                routes: [{ method: EHTTPMethod.GET, path: '/x', action }],
                middlewares: { before: [before] },
            });
            server.controller.add(controller);
            // Get response
            const response = await makeRequest(server, 'api/x');
            // Get json
            const json = await response.json();
            expect(json).toStrictEqual({ error: 1 });
            expect(before.handle).toHaveBeenCalledOnce();
            expect(action).not.toHaveBeenCalled();
        });
        it('should add middleware and stop action on route level', async () => {
            const action = vi.fn((_, res) => res.send({ response: 1 }));
            const before = makeMiddleware((request, response) => response.send({ error: 1 }));
            const controller = makeController({
                path: '/api',
                routes: [{ method: EHTTPMethod.GET, path: '/x', action, middlewares: { before: [before] } }],
                middlewares: { before: [] },
            });
            server.controller.add(controller);
            // Get response
            const response = await makeRequest(server, 'api/x');
            // Get json
            const json = await response.json();
            expect(json).toStrictEqual({ error: 1 });
            expect(before.handle).toHaveBeenCalledOnce();
            expect(action).not.toHaveBeenCalled();
        });

        it('should add middleware and continue action on controller level', async () => {
            const action = vi.fn((_, res) => res.send({ response: 1 }));
            const before = makeMiddleware((request, response, next) => next());
            const controller = makeController({
                path: '/api',
                routes: [{ method: EHTTPMethod.GET, path: '/x', action }],
                middlewares: { before: [before] },
            });
            server.controller.add(controller);
            // Get response
            const response = await makeRequest(server, 'api/x');
            // Get json
            const json = await response.json();
            expect(json).toStrictEqual({ response: 1 });
            expect(before.handle).toHaveBeenCalledOnce();
            expect(action).toHaveBeenCalledOnce();
        });
        it('should add middleware and continue action on route level', async () => {
            const action = vi.fn((_, res) => res.send({ response: 1 }));
            const before = makeMiddleware((request, response, next) => next());
            const controller = makeController({
                path: '/api',
                routes: [{ method: EHTTPMethod.GET, path: '/x', action, middlewares: { before: [before] } }],
                middlewares: { before: [] },
            });
            server.controller.add(controller);
            // Get response
            const response = await makeRequest(server, 'api/x');
            // Get json
            const json = await response.json();
            expect(json).toStrictEqual({ response: 1 });
            expect(before.handle).toHaveBeenCalledOnce();
            expect(action).toHaveBeenCalledOnce();
        });

        it('should register multiple routes from the same controller', async () => {
            const action = vi.fn((_, res) => res.send({ response: 1 }));
            const action2 = vi.fn((_, res) => res.send({ response: 2 }));
            const before = makeMiddleware((request, response, next) => next());
            const controller = makeController({
                path: '/api',
                routes: [
                    { method: EHTTPMethod.GET, path: '/x', action, middlewares: { before: [before] } },
                    { method: EHTTPMethod.GET, path: '/y', action: action2, middlewares: { before: [before] } },
                ],
                middlewares: { before: [] },
            });
            server.controller.add(controller);
            // Get responses
            const response = await makeRequest(server, 'api/x');
            const response2 = await makeRequest(server, 'api/y');
            // Get json
            const json = await response.json();
            const json2 = await response2.json();
            expect(json).toStrictEqual({ response: 1 });
            expect(json2).toStrictEqual({ response: 2 });
            expect(before.handle).toHaveBeenCalledTimes(2);
            expect(action).toHaveBeenCalledOnce();
            expect(action2).toHaveBeenCalledOnce();
        });

        it('should register subcontroller on a controller', async () => {
            const action = vi.fn((_, res) => res.send({ response: 2 }));
            const before = makeMiddleware((request, response, next) => next());
            const subController = makeController({
                path: '/sub',
                routes: [{ method: EHTTPMethod.GET, path: '', action }],
            });
            const controller = makeController({
                path: '/api',
                routes: [
                    {
                        method: EHTTPMethod.GET,
                        path: '/x',
                        action: (_, res) => res.send({ response: 1 }),
                        middlewares: { before: [] },
                    },
                ],
                subControllers: [subController],
                middlewares: { before: [before] },
            });
            server.controller.add(controller);
            // Get response
            const response = await makeRequest(server, 'api/x');
            const response2 = await makeRequest(server, 'api/sub');
            // Get json
            const json = await response.json();
            const json2 = await response2.json();
            expect(json).toStrictEqual({ response: 1 });
            expect(json2).toStrictEqual({ response: 2 });
            expect(before.handle).toHaveBeenCalledTimes(2);
            expect(action).toHaveBeenCalledOnce();
        });
    });

    describe('start', () => {
        it('should call server.listen with the configured port', () => {
            const server = new HTTPServer(5000);
            const listenSpy = vi.spyOn(server['server'], 'listen').mockImplementation((() => server['server']) as any);

            server.start();

            expect(listenSpy).toHaveBeenCalledWith(5000);
        });

        it('should start server on random port', () => {
            const server = new HTTPServer();
            const { port: portBefore } = server;

            server.start();

            const { port: portAfter } = server;

            expect(portBefore).toBe(0);
            expect(portAfter).not.toBe(portBefore);
        });
    });
});
