import { ContainerModule } from 'inversify';

import { ITrustedJwtIssuerController, ITrustedJwtIssuersController, ITrustedJwtIssuerService } from './interfaces';

import { TrustTokens } from './trust.tokens';

import { TrustedJwtIssuerController } from './controllers/trusted-jwt-issuer.controller';
import { TrustedJwtIssuersController } from './controllers/trusted-jwt-issuers.controller';
import { TrustedJwtIssuerService } from './services/trusted-jwt-issuer.service';

const trustModule = new ContainerModule(({ bind }) => {
    bind<ITrustedJwtIssuerService>(TrustTokens.ITrustedJwtIssuerService).to(TrustedJwtIssuerService);
    bind<ITrustedJwtIssuersController>(TrustTokens.ITrustedJwtIssuersController).to(TrustedJwtIssuersController);
    bind<ITrustedJwtIssuerController>(TrustTokens.ITrustedJwtIssuerController).to(TrustedJwtIssuerController);
});

export { ITrustedJwtIssuersController, trustModule, TrustTokens };
