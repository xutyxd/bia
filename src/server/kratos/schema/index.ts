import { ContainerModule } from 'inversify';

import { ISchemasController, ISchemaService } from './interfaces';

import { SchemaTokens } from './schema.tokens';

import { SchemasController } from './controllers/schemas.controller';
import { SchemaService } from './services/schema.service';

const schemaModule = new ContainerModule(({ bind }) => {
    bind<ISchemaService>(SchemaTokens.ISchemaService).to(SchemaService);
    bind<ISchemasController>(SchemaTokens.ISchemasController).to(SchemasController);
});

export { ISchemasController, schemaModule, SchemaTokens };
