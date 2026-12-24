import { ContainerModule } from 'inversify';

import { INamespacesController, INamespaceService } from './interfaces';

import { NamespaceTokens } from './namespace.tokens';

import { NamespacesController } from './controllers/namespaces.controller';
import { NamespaceService } from './services/namespace.service';

const namespaceModule = new ContainerModule(({ bind }) => {
    bind<INamespaceService>(NamespaceTokens.INamespaceService).to(NamespaceService);
    bind<INamespacesController>(NamespaceTokens.INamespacesController).to(NamespacesController);
});

export { INamespacesController, INamespaceService, namespaceModule, NamespaceTokens };
