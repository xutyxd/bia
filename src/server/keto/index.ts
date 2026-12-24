import { ContainerModule } from 'inversify';

import { Configuration, PermissionApi, RelationshipApi } from '@ory/keto-client-fetch';

import { CommonTokens, IEnvironmentService } from '../crosscutting/common';

import { IKetoCheck, IKetoController, IKetoService } from './interfaces';

import { KetoTokens } from './keto.tokens';

import { KetoController } from './controllers/keto.controller';
import { graphModule } from './graph';
import { namespaceModule } from './namespace';
import { permissionModule } from './permission';
import { relationTupleModule } from './relation-tuple';
import { KetoService } from './services/keto.service';

/** Clients of Keto: reading and writing are two APIs, both only reachable inside the cluster */
const ketoModule = new ContainerModule(({ bind }) => {
    bind<PermissionApi>(KetoTokens.PermissionApi).toDynamicValue((context) => {
        const { ketoReadUrl } = context.get<IEnvironmentService>(CommonTokens.IEnvironmentService);

        return new PermissionApi(new Configuration({ basePath: ketoReadUrl }));
    });
    bind<RelationshipApi>(KetoTokens.RelationshipReadApi).toDynamicValue((context) => {
        const { ketoReadUrl } = context.get<IEnvironmentService>(CommonTokens.IEnvironmentService);

        return new RelationshipApi(new Configuration({ basePath: ketoReadUrl }));
    });
    bind<RelationshipApi>(KetoTokens.RelationshipWriteApi).toDynamicValue((context) => {
        const { ketoWriteUrl } = context.get<IEnvironmentService>(CommonTokens.IEnvironmentService);

        return new RelationshipApi(new Configuration({ basePath: ketoWriteUrl }));
    });
    bind<IKetoService>(KetoTokens.IKetoService).to(KetoService);
    bind<IKetoController>(KetoTokens.IKetoController).to(KetoController);
});

/** Everything of Keto, to load in the container */
const ketoModules = [ketoModule, relationTupleModule, permissionModule, graphModule, namespaceModule];

export { IKetoCheck, IKetoController, IKetoService, ketoModules, KetoTokens };
