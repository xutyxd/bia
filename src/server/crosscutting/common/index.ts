import { ContainerModule } from 'inversify';

import { IHTTPMiddleware } from '../http-server/interfaces/http-middleware.interface';

import { IEnvironmentService, ILoggerService } from './interfaces';

import { CommonTokens } from './common.tokens';

import { CORS } from './middlewares/cors.middleware';
import { Language } from './middlewares/language.middleware';
import { SecurityHeaders } from './middlewares/security-headers.middleware';
import { ValidateOrigin } from './middlewares/validate-origin.middleware';
import { ConsoleLoggerService, EnvironmentService } from './services';

const commonModule = new ContainerModule(({ bind }) => {
    bind<IEnvironmentService>(CommonTokens.IEnvironmentService).to(EnvironmentService);
    bind<ILoggerService>(CommonTokens.ILoggerService).to(ConsoleLoggerService);
    bind<IHTTPMiddleware>(CommonTokens.ICORS).to(CORS);
    bind<IHTTPMiddleware>(CommonTokens.ISecurityHeaders).to(SecurityHeaders);
    bind<IHTTPMiddleware>(CommonTokens.ILanguage).to(Language);
    bind<IHTTPMiddleware>(CommonTokens.IValidateOrigin).to(ValidateOrigin);
});

export { commonModule, CommonTokens, IEnvironmentService, ILoggerService };
