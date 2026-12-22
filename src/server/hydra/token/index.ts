import { ContainerModule } from 'inversify';

import { ITokensController, ITokenService } from './interfaces';

import { TokenTokens } from './token.tokens';

import { TokensController } from './controllers/tokens.controller';
import { TokenService } from './services/token.service';

const tokenModule = new ContainerModule(({ bind }) => {
    bind<ITokenService>(TokenTokens.ITokenService).to(TokenService);
    bind<ITokensController>(TokenTokens.ITokensController).to(TokensController);
});

export { ITokensController, tokenModule, TokenTokens };
