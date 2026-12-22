import { IdentitySchema } from '../../../../package';

export interface ISchemaService {
    list: () => Promise<IdentitySchema[]>;
}
