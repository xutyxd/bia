import { ContainerModule } from 'inversify';

import { IOryErrorService } from './interfaces';

import { OryTokens } from './ory.tokens';

import { OryErrorService } from './services/ory-error.service';

/** What every Ory API shares. The clients of each one live in its layer: kratos, hydra and keto */
const oryModule = new ContainerModule(({ bind }) => {
    bind<IOryErrorService>(OryTokens.IOryErrorService).to(OryErrorService);
});

export { IOryErrorService, oryModule, OryTokens };
