import { ContainerModule } from 'inversify';

import { IHTTPMiddleware } from '../crosscutting/http-server/interfaces';

import {
    IAuthService,
    ICurrentSession,
    IMeController,
    IMySessionsController,
    IMySessionService,
    IValidatePermission,
} from './interfaces';

import { AuthTokens } from './auth.tokens';

import { MeController } from './controllers/me.controller';
import { MySessionsController } from './controllers/my-sessions.controller';
import { ValidatePermission } from './middlewares/validate-permission.middleware';
import { ValidateSession } from './middlewares/validate-session.middleware';
import { ValidateTarget } from './middlewares/validate-target.middleware';
import { AuthService } from './services/auth.service';
import { MySessionService } from './services/my-session.service';

const authModule = new ContainerModule(({ bind }) => {
    bind<IAuthService>(AuthTokens.IAuthService).to(AuthService);
    bind<IHTTPMiddleware>(AuthTokens.IValidateSession).to(ValidateSession);
    bind<IHTTPMiddleware>(AuthTokens.IValidateTarget).to(ValidateTarget);
    bind<IValidatePermission>(AuthTokens.IValidatePermission).to(ValidatePermission);
    bind<IMySessionService>(AuthTokens.IMySessionService).to(MySessionService);
    bind<IMySessionsController>(AuthTokens.IMySessionsController).to(MySessionsController);
    bind<IMeController>(AuthTokens.IMeController).to(MeController);
});

export { authModule, AuthTokens, IAuthService, ICurrentSession, IMeController, IValidatePermission };
