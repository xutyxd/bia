import express, { Router } from 'express';
import http, { ServerOptions } from 'http';
import { AddressInfo } from 'net';

import { IHTTPController, IHTTPMiddleware } from '../interfaces';

export class HTTPServer {
    private router;

    private server;

    private Port: number;

    public get port() {
        return this.Port;
    }

    public app;

    constructor(port: number = 0, options: ServerOptions = {}) {
        const app = (this.app = express());
        const router = (this.router = Router({ mergeParams: true }));
        this.server = http.createServer(options, app);
        this.Port = port;

        app.disable('x-powered-by');
        app.use(express.json());
        app.use(router);
    }

    public middleware = {
        add: (httpMiddleware: IHTTPMiddleware) => {
            this.router.use(httpMiddleware.handle.bind(httpMiddleware));
        },
    };

    public controller = {
        add: (httpController: IHTTPController, parent = this.router) => {
            // With this, allow child to read params from its parents
            const router = express.Router({ mergeParams: true });
            // Apply controller level middlewares
            if (httpController.middlewares?.before?.length) {
                const handlers = httpController.middlewares.before.map((m) => m.handle.bind(m));
                router.use(...handlers);
            }

            // Then apply internal routes
            httpController.routes.forEach((route) => {
                const fullPath = route.path || '/';
                const { before = [], after = [] } = route.middlewares || {};
                const handlers = [
                    ...before.map((m) => m.handle.bind(m)),
                    route.action,
                    ...after.map((m) => m.handle.bind(m)),
                ];

                router[route.method](fullPath, ...handlers);
            });

            httpController.subControllers?.forEach((controller) => this.controller.add(controller, router));
            parent.use(httpController.path, router);
        },
    };

    public start() {
        this.server.listen(this.port);
        const address = this.server.address();
        this.Port = (address as AddressInfo)?.port || parseInt(address as string);
    }

    public async close() {
        return new Promise((resolve) => {
            this.server.close(resolve);
        });
    }
}
