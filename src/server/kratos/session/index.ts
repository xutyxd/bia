import { ContainerModule } from 'inversify';

import { ISessionController, ISessionsController, ISessionService } from './interfaces';

import { SessionTokens } from './session.tokens';

import { SessionController } from './controllers/session.controller';
import { SessionsController } from './controllers/sessions.controller';
import { SessionService } from './services/session.service';

const sessionModule = new ContainerModule(({ bind }) => {
    bind<ISessionService>(SessionTokens.ISessionService).to(SessionService);
    bind<ISessionsController>(SessionTokens.ISessionsController).to(SessionsController);
    bind<ISessionController>(SessionTokens.ISessionController).to(SessionController);
});

export { ISessionsController, ISessionService, sessionModule, SessionTokens };
