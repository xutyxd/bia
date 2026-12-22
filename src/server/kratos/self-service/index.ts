import { ContainerModule } from 'inversify';

import { IFlowController, IFlowErrorController, IFlowService, ISelfServiceController } from './interfaces';

import { SelfServiceTokens } from './self-service.tokens';

import { FlowErrorController } from './controllers/flow-error.controller';
import { FlowController } from './controllers/flow.controller';
import { SelfServiceController } from './controllers/self-service.controller';
import { FlowService } from './services/flow.service';

const selfServiceModule = new ContainerModule(({ bind }) => {
    bind<IFlowService>(SelfServiceTokens.IFlowService).to(FlowService);
    bind<IFlowController>(SelfServiceTokens.IFlowController).to(FlowController);
    bind<IFlowErrorController>(SelfServiceTokens.IFlowErrorController).to(FlowErrorController);
    bind<ISelfServiceController>(SelfServiceTokens.ISelfServiceController).to(SelfServiceController);
});

export { IFlowController, IFlowErrorController, ISelfServiceController, selfServiceModule, SelfServiceTokens };
