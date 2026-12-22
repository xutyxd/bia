import { ContainerModule } from 'inversify';

import { ICheckController, IExpandController, IPermissionService } from './interfaces';

import { PermissionTokens } from './permission.tokens';

import { CheckController } from './controllers/check.controller';
import { ExpandController } from './controllers/expand.controller';
import { PermissionService } from './services/permission.service';

const permissionModule = new ContainerModule(({ bind }) => {
    bind<IPermissionService>(PermissionTokens.IPermissionService).to(PermissionService);
    bind<ICheckController>(PermissionTokens.ICheckController).to(CheckController);
    bind<IExpandController>(PermissionTokens.IExpandController).to(ExpandController);
});

export { ICheckController, IExpandController, permissionModule, PermissionTokens };
