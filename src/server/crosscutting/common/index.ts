import { ContainerModule } from 'inversify';

import { IHTTPMiddleware } from '../http-server/interfaces/http-middleware.interface';

import { IEnvironmentService, IErrorHandler, ILoggerService, LogFields } from './interfaces';

import { CommonTokens } from './common.tokens';

import { CORS } from './middlewares/cors.middleware';
import { ErrorHandler } from './middlewares/error-handler.middleware';
import { Language } from './middlewares/language.middleware';
import { RequestId } from './middlewares/request-id.middleware';
import { SecurityHeaders } from './middlewares/security-headers.middleware';
import { ValidateOrigin } from './middlewares/validate-origin.middleware';
import { EnvironmentService, LoggerService } from './services';

const commonModule = new ContainerModule(({ bind }) => {
    bind<IEnvironmentService>(CommonTokens.IEnvironmentService).to(EnvironmentService);
    bind<ILoggerService>(CommonTokens.ILoggerService).to(LoggerService);
    bind<IErrorHandler>(CommonTokens.IErrorHandler).to(ErrorHandler);
    bind<IHTTPMiddleware>(CommonTokens.IRequestId).to(RequestId);
    bind<IHTTPMiddleware>(CommonTokens.ICORS).to(CORS);
    bind<IHTTPMiddleware>(CommonTokens.ISecurityHeaders).to(SecurityHeaders);
    bind<IHTTPMiddleware>(CommonTokens.ILanguage).to(Language);
    bind<IHTTPMiddleware>(CommonTokens.IValidateOrigin).to(ValidateOrigin);
});

export { commonModule, CommonTokens, IEnvironmentService, IErrorHandler, ILoggerService, LogFields };
