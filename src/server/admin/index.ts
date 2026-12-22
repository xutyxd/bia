import { ContainerModule } from 'inversify';

import { IAdminController } from './interfaces/admin.controller.interface';

import { AdminTokens } from './admin.tokens';

import { AdminController } from './controllers/admin.controller';

const adminModule = new ContainerModule(({ bind }) => {
    bind<IAdminController>(AdminTokens.IAdminController).to(AdminController);
});

export { adminModule, AdminTokens, IAdminController };
