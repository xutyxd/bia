import { IdentityApi } from '@ory/kratos-client-fetch';

import { SchemaService } from './schema.service';

describe('SchemaService', () => {
    const identityApi = { listIdentitySchemas: vi.fn() };
    const service = new SchemaService(identityApi as unknown as IdentityApi);

    describe('SchemaService list', () => {
        it('should return id and schema', async () => {
            const schema = { type: 'object' };
            identityApi.listIdentitySchemas.mockResolvedValue([{ id: 'default', schema }]);

            await expect(service.list()).resolves.toStrictEqual([{ id: 'default', schema }]);
        });
    });
});
