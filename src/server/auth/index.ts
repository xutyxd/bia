import { ContainerModule } from 'inversify';

import { IHTTPMiddleware } from '../crosscutting/http-server/interfaces';

import { IAuthService, ICurrentSession, IMeController, IMySessionsController, IMySessionService } from './interfaces';

import { AuthTokens } from './auth.tokens';

import { MeController } from './controllers/me.controller';
import { MySessionsController } from './controllers/my-sessions.controller';
import { ValidateAdmin } from './middlewares/validate-admin.middleware';
import { ValidateAdminPage } from './middlewares/validate-admin-page.middleware';
import { ValidateSession } from './middlewares/validate-session.middleware';
import { AuthService } from './services/auth.service';
import { MySessionService } from './services/my-session.service';

const authModule = new ContainerModule(({ bind }) => {
    bind<IAuthService>(AuthTokens.IAuthService).to(AuthService);
    bind<IHTTPMiddleware>(AuthTokens.IValidateSession).to(ValidateSession);
    bind<IHTTPMiddleware>(AuthTokens.IValidateAdmin).to(ValidateAdmin);
    bind<IHTTPMiddleware>(AuthTokens.IValidateAdminPage).to(ValidateAdminPage);
    bind<IMySessionService>(AuthTokens.IMySessionService).to(MySessionService);
    bind<IMySessionsController>(AuthTokens.IMySessionsController).to(MySessionsController);
    bind<IMeController>(AuthTokens.IMeController).to(MeController);
});

export { authModule, AuthTokens, IAuthService, ICurrentSession, IMeController };
