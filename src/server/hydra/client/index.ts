import { ContainerModule } from 'inversify';

import { IOAuth2ClientController, IOAuth2ClientsController, IOAuth2ClientService } from './interfaces';

import { ClientTokens } from './client.tokens';

import { OAuth2ClientController } from './controllers/oauth2-client.controller';
import { OAuth2ClientsController } from './controllers/oauth2-clients.controller';
import { OAuth2ClientService } from './services/oauth2-client.service';

const clientModule = new ContainerModule(({ bind }) => {
    bind<IOAuth2ClientService>(ClientTokens.IOAuth2ClientService).to(OAuth2ClientService);
    bind<IOAuth2ClientsController>(ClientTokens.IOAuth2ClientsController).to(OAuth2ClientsController);
    bind<IOAuth2ClientController>(ClientTokens.IOAuth2ClientController).to(OAuth2ClientController);
});

export { clientModule, ClientTokens, IOAuth2ClientsController };
