import { ContainerModule } from 'inversify';

import { IGraphController, IGraphService } from './interfaces';

import { GraphTokens } from './graph.tokens';

import { GraphController } from './controllers/graph.controller';
import { GraphService } from './services/graph.service';

const graphModule = new ContainerModule(({ bind }) => {
    bind<IGraphService>(GraphTokens.IGraphService).to(GraphService);
    bind<IGraphController>(GraphTokens.IGraphController).to(GraphController);
});

export { graphModule, GraphTokens, IGraphController };
