import { inject, injectable } from 'inversify';

import { IdentityApi } from '@ory/kratos-client-fetch';

import { IdentitySchema } from '../../../../package';

import { KratosTokens } from '../../kratos.tokens';

import { ISchemaService } from '../interfaces';

@injectable()
export class SchemaService implements ISchemaService {
    constructor(@inject(KratosTokens.IdentityApi) private readonly identityApi: IdentityApi) {}

    public async list() {
        const schemas = await this.identityApi.listIdentitySchemas();

        return schemas.map(({ id, schema }) => ({ id, schema: schema as IdentitySchema['schema'] }));
    }
}
