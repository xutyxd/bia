import { JsonWebKey, JsonWebKeyCreate, JsonWebKeySet } from '../../../../package';

export interface IJsonWebKeyService {
    /** The sets of HYDRA_KEY_SETS: Hydra can not list them */
    listSets: () => Promise<JsonWebKeySet[]>;
    create: (set: string, key: JsonWebKeyCreate) => Promise<JsonWebKey>;
    delete: (set: string, kid: string) => Promise<void>;
}
