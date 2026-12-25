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
import { IHTTPController, IHTTPMiddleware } from './crosscutting/http-server/interfaces';
// Modules
import { auditModule, AuditTokens, IAuditTrail } from './crosscutting/audit';
import {
    commonModule,
    CommonTokens,
    IEnvironmentService,
    IErrorHandler,
    ILoggerService,
} from './crosscutting/common';
import { captureConsole } from './crosscutting/common/functions/capture-console.function';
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
// Access
import { accessModule } from './access';
// Admin
import { adminModule, AdminTokens, IAdminController } from './admin';

const browserDistFolder = join(import.meta.dirname, '../browser');

const angularApp = new AngularNodeAppEngine();

const appContainer = new Container();
appContainer.load(
    commonModule,
    auditModule,
    oryModule,
    healthCheckModule,
    authModule,
    ...kratosModules,
    ...hydraModules,
    ...ketoModules,
    accessModule,
    adminModule,
);

const environment = appContainer.get<IEnvironmentService>(CommonTokens.IEnvironmentService);
const logger = appContainer.get<ILoggerService>(CommonTokens.ILoggerService);
const errorHandler = appContainer.get<IErrorHandler>(CommonTokens.IErrorHandler);
const auditTrail = appContainer.get<IAuditTrail>(AuditTokens.IAuditTrail);
const requestId = appContainer.get<IHTTPMiddleware>(CommonTokens.IRequestId);
const cors = appContainer.get<IHTTPMiddleware>(CommonTokens.ICORS);
const securityHeaders = appContainer.get<IHTTPMiddleware>(CommonTokens.ISecurityHeaders);
const language = appContainer.get<IHTTPMiddleware>(CommonTokens.ILanguage);

const healthCheckController = appContainer.get<IHealthCheckController>(HealthCheckTokens.IHealthCheckController);
const meController = appContainer.get<IMeController>(AuthTokens.IMeController);
const flowController = appContainer.get<IFlowController>(SelfServiceTokens.IFlowController);
const flowErrorController = appContainer.get<IFlowErrorController>(SelfServiceTokens.IFlowErrorController);
const selfServiceController = appContainer.get<ISelfServiceController>(SelfServiceTokens.ISelfServiceController);
const adminController = appContainer.get<IAdminController>(AdminTokens.IAdminController);
const oauth2FlowController = appContainer.get<IOAuth2FlowController>(FlowTokens.IOAuth2FlowController);
const oauth2PageController = appContainer.get<IOAuth2PageController>(FlowTokens.IOAuth2PageController);

const server = new HTTPServer(Number(environment.serverPort));

server.middleware.add(requestId);
server.middleware.add(securityHeaders);
server.middleware.add(cors);
server.middleware.add(language);

const controllers: IHTTPController[] = [
    healthCheckController,
    meController,
    flowController,
    flowErrorController,
    adminController,
    oauth2FlowController,
    oauth2PageController,
    selfServiceController,
];

controllers.forEach((controller) => {
    // Before it, to also see what it rejects
    server.controller.add(auditTrail.for(controller));
    server.controller.add(controller);
});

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

/** Whatever failed above */
server.app.use(errorHandler.handle.bind(errorHandler));

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `SERVER_PORT` environment variable, or defaults to 4200.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
    captureConsole(logger);

    try {
        server.start();
        logger.info('Server listening', { port: server.port });
    } catch (error) {
        logger.error('Server can not start', { error });
        throw error;
    }
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(server.app);
