import { ContainerModule } from 'inversify';

import { IAccessController, IAccessService } from './interfaces';

import { AccessTokens } from './access.tokens';

import { AccessController } from './controllers/access.controller';
import { AccessService } from './services/access.service';

const accessModule = new ContainerModule(({ bind }) => {
    bind<IAccessService>(AccessTokens.IAccessService).to(AccessService);
    bind<IAccessController>(AccessTokens.IAccessController).to(AccessController);
});

export { accessModule, AccessTokens, IAccessController };
