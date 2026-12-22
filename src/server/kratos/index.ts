import { ContainerModule } from 'inversify';

import { Configuration, CourierApi, FrontendApi, IdentityApi } from '@ory/kratos-client-fetch';

import { CommonTokens, IEnvironmentService } from '../crosscutting/common';

import { IKratosController } from './interfaces/kratos.controller.interface';

import { KratosTokens } from './kratos.tokens';

import { KratosController } from './controllers/kratos.controller';
import { identityModule } from './identity';
import { messageModule } from './message';
import { schemaModule } from './schema';
import { selfServiceModule } from './self-service';
import { sessionModule } from './session';

/** Clients of Kratos: the public API acts as the user of the cookie, the admin one as anybody */
const kratosModule = new ContainerModule(({ bind }) => {
    bind<FrontendApi>(KratosTokens.FrontendApi).toDynamicValue((context) => {
        const { kratosPublicUrl } = context.get<IEnvironmentService>(CommonTokens.IEnvironmentService);

        return new FrontendApi(new Configuration({ basePath: kratosPublicUrl }));
    });
    bind<IdentityApi>(KratosTokens.IdentityApi).toDynamicValue((context) => {
        const { kratosAdminUrl } = context.get<IEnvironmentService>(CommonTokens.IEnvironmentService);

        return new IdentityApi(new Configuration({ basePath: kratosAdminUrl }));
    });
    bind<CourierApi>(KratosTokens.CourierApi).toDynamicValue((context) => {
        const { kratosAdminUrl } = context.get<IEnvironmentService>(CommonTokens.IEnvironmentService);

        return new CourierApi(new Configuration({ basePath: kratosAdminUrl }));
    });
    bind<IKratosController>(KratosTokens.IKratosController).to(KratosController);
});

/** Everything of Kratos, to load in the container */
const kratosModules = [kratosModule, identityModule, sessionModule, messageModule, schemaModule, selfServiceModule];

export { IKratosController, kratosModules, KratosTokens };
