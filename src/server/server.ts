import 'reflect-metadata';

import {
    AngularNodeAppEngine,
    createNodeRequestHandler,
    isMainModule,
    writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { Container } from 'inversify';
import { join } from 'node:path';

// HTTP
import { HTTPServer } from './crosscutting/http-server/classes/http-server.class';
import { IHTTPMiddleware } from './crosscutting/http-server/interfaces';
// Modules
import { commonModule, CommonTokens, IEnvironmentService } from './crosscutting/common';
import { oryModule } from './crosscutting/ory';
import { FlowTokens, hydraModules, IOAuth2FlowController, IOAuth2PageController } from './hydra';
import { ketoModules } from './keto';
import { kratosModules } from './kratos';
// HeathCheck
import { healthCheckModule, HealthCheckTokens, IHealthCheckController } from './crosscutting/health-check';
// Auth
import { authModule, AuthTokens, IMeController } from './auth';
// Self service
import {
    IFlowController,
    IFlowErrorController,
    ISelfServiceController,
    SelfServiceTokens,
} from './kratos/self-service';
// Admin
import { adminModule, AdminTokens, IAdminController } from './admin';
// Guides
import { guidesModule, GuidesTokens, IGuidesController } from './guides';

const browserDistFolder = join(import.meta.dirname, '../browser');

const angularApp = new AngularNodeAppEngine();

const appContainer = new Container();
appContainer.load(
    commonModule,
    oryModule,
    healthCheckModule,
    authModule,
    ...kratosModules,
    ...hydraModules,
    ...ketoModules,
    adminModule,
    guidesModule,
);

const environment = appContainer.get<IEnvironmentService>(CommonTokens.IEnvironmentService);
const cors = appContainer.get<IHTTPMiddleware>(CommonTokens.ICORS);
const securityHeaders = appContainer.get<IHTTPMiddleware>(CommonTokens.ISecurityHeaders);
const language = appContainer.get<IHTTPMiddleware>(CommonTokens.ILanguage);

const healthCheckController = appContainer.get<IHealthCheckController>(HealthCheckTokens.IHealthCheckController);
const meController = appContainer.get<IMeController>(AuthTokens.IMeController);
const flowController = appContainer.get<IFlowController>(SelfServiceTokens.IFlowController);
const flowErrorController = appContainer.get<IFlowErrorController>(SelfServiceTokens.IFlowErrorController);
const selfServiceController = appContainer.get<ISelfServiceController>(SelfServiceTokens.ISelfServiceController);
const adminController = appContainer.get<IAdminController>(AdminTokens.IAdminController);
const guidesController = appContainer.get<IGuidesController>(GuidesTokens.IGuidesController);
const oauth2FlowController = appContainer.get<IOAuth2FlowController>(FlowTokens.IOAuth2FlowController);
const oauth2PageController = appContainer.get<IOAuth2PageController>(FlowTokens.IOAuth2PageController);

const server = new HTTPServer(Number(environment.serverPort));

server.middleware.add(securityHeaders);
server.middleware.add(cors);
server.middleware.add(language);

server.controller.add(healthCheckController);
server.controller.add(meController);
server.controller.add(flowController);
server.controller.add(flowErrorController);
server.controller.add(adminController);
server.controller.add(guidesController);
server.controller.add(oauth2FlowController);
server.controller.add(oauth2PageController);
server.controller.add(selfServiceController);

/**
 * Serve static files from /browser
 */
server.app.use(
    express.static(browserDistFolder, {
        maxAge: '1y',
        index: false,
        redirect: false,
    }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
server.app.use((req, res, next) => {
    angularApp
        .handle(req)
        .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
        .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `SERVER_PORT` environment variable, or defaults to 4200.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
    try {
        server.start();
        console.log(`Node Express server listening on http://localhost:${server.port}`);
    } catch (error) {
        console.log('Error:', error);
        throw error;
    }
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(server.app);
