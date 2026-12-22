import { ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';

import { provideServerAuthApi } from '@common/providers/server-auth-api.provider';

import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

const serverConfig: ApplicationConfig = {
    providers: [provideServerRendering(withRoutes(serverRoutes)), provideServerAuthApi()],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
