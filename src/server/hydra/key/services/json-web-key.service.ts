import { randomUUID } from 'node:crypto';

import { inject, injectable } from 'inversify';

import { JwkApi } from '@ory/hydra-client-fetch';

import { JsonWebKeyCreate } from '../../../../package';

import { CommonTokens, IEnvironmentService } from '../../../crosscutting/common';

import { HydraTokens } from '../../hydra.tokens';

import { toPublicKey } from '../functions/to-public-key.function';
import { IJsonWebKeyService } from '../interfaces';

@injectable()
export class JsonWebKeyService implements IJsonWebKeyService {
    constructor(
        @inject(HydraTokens.JwkApi) private readonly jwkApi: JwkApi,
        @inject(CommonTokens.IEnvironmentService)
        private readonly environment: Pick<IEnvironmentService, 'hydraKeySets'>,
    ) {}

    private async keys(set: string) {
        try {
            const { keys = [] } = await this.jwkApi.getJsonWebKeySet({ set });

            return keys.map(toPublicKey);
        } catch (error) {
            // Hydra creates some sets the first time it needs them
            if ((error as { response?: Response }).response?.status === 404) {
                return [];
            }

            throw error;
        }
    }

    public async listSets() {
        return Promise.all(this.environment.hydraKeySets.map(async (set) => ({ set, keys: await this.keys(set) })));
    }

    public async create(set: string, { alg, use, kid = randomUUID() }: JsonWebKeyCreate) {
        // Adds the key to the set: the older ones keep verifying the tokens they signed
        const { keys = [] } = await this.jwkApi.createJsonWebKeySet({ set, createJsonWebKeySet: { alg, use, kid } });
        const key = keys.find((item) => item.kid === kid) ?? keys[0];

        return toPublicKey(key);
    }

    public async delete(set: string, kid: string) {
        await this.jwkApi.deleteJsonWebKey({ set, kid });
    }
}
