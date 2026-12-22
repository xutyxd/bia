import { ContainerModule } from 'inversify';

import { IOAuth2FlowController, IOAuth2FlowService, IOAuth2PageController } from './interfaces';

import { FlowTokens } from './flow.tokens';

import { OAuth2FlowController } from './controllers/oauth2-flow.controller';
import { OAuth2PageController } from './controllers/oauth2-page.controller';
import { OAuth2FlowService } from './services/oauth2-flow.service';

/** Hydra delegates in this app the login, the consent and the logout of its OAuth2 flows */
const flowModule = new ContainerModule(({ bind }) => {
    bind<IOAuth2FlowService>(FlowTokens.IOAuth2FlowService).to(OAuth2FlowService);
    bind<IOAuth2FlowController>(FlowTokens.IOAuth2FlowController).to(OAuth2FlowController);
    bind<IOAuth2PageController>(FlowTokens.IOAuth2PageController).to(OAuth2PageController);
});

export { flowModule, FlowTokens, IOAuth2FlowController, IOAuth2PageController };
