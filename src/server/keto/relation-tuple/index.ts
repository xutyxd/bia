import { ContainerModule } from 'inversify';

import { IRelationTuplesController, IRelationTupleService } from './interfaces';

import { RelationTupleTokens } from './relation-tuple.tokens';

import { RelationTuplesController } from './controllers/relation-tuples.controller';
import { RelationTupleService } from './services/relation-tuple.service';

const relationTupleModule = new ContainerModule(({ bind }) => {
    bind<IRelationTupleService>(RelationTupleTokens.IRelationTupleService).to(RelationTupleService);
    bind<IRelationTuplesController>(RelationTupleTokens.IRelationTuplesController).to(RelationTuplesController);
});

export { IRelationTuplesController, relationTupleModule, RelationTupleTokens };
