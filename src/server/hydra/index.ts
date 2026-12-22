import { ContainerModule } from 'inversify';

import { Configuration, JwkApi, OAuth2Api } from '@ory/hydra-client-fetch';

import { CommonTokens, IEnvironmentService } from '../crosscutting/common';

import { IHydraController } from './interfaces/hydra.controller.interface';

import { HydraTokens } from './hydra.tokens';

import { clientModule } from './client';
import { HydraController } from './controllers/hydra.controller';
import { flowModule, FlowTokens, IOAuth2FlowController, IOAuth2PageController } from './flow';
import { keyModule } from './key';
import { subjectModule } from './subject';
import { tokenModule } from './token';
import { trustModule } from './trust';

/** Clients of the admin API of Hydra, only reachable inside the cluster */
const hydraModule = new ContainerModule(({ bind }) => {
    bind<OAuth2Api>(HydraTokens.OAuth2Api).toDynamicValue((context) => {
        const { hydraAdminUrl } = context.get<IEnvironmentService>(CommonTokens.IEnvironmentService);

        return new OAuth2Api(new Configuration({ basePath: hydraAdminUrl }));
    });
    bind<JwkApi>(HydraTokens.JwkApi).toDynamicValue((context) => {
        const { hydraAdminUrl } = context.get<IEnvironmentService>(CommonTokens.IEnvironmentService);

        return new JwkApi(new Configuration({ basePath: hydraAdminUrl }));
    });
    bind<IHydraController>(HydraTokens.IHydraController).to(HydraController);
});

/** Everything of Hydra, to load in the container */
const hydraModules = [hydraModule, clientModule, subjectModule, keyModule, trustModule, tokenModule, flowModule];

export { FlowTokens, hydraModules, HydraTokens, IHydraController, IOAuth2FlowController, IOAuth2PageController };
