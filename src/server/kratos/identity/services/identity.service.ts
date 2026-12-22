import { inject, injectable } from 'inversify';

import { IdentityApi } from '@ory/kratos-client-fetch';

import { IdentityCreate, IdentityUpdate } from '../../../../package';

import { KratosTokens } from '../../kratos.tokens';
import { nextPageToken } from '../../../crosscutting/ory/functions/next-page-token.function';

import { toIdentity } from '../functions/to-identity.function';
import { IIdentityListRequest, IIdentityService } from '../interfaces';

const PAGE_SIZE = 25;

@injectable()
export class IdentityService implements IIdentityService {
    constructor(@inject(KratosTokens.IdentityApi) private readonly identityApi: IdentityApi) {}

    public async list({ search, ids, pageToken }: IIdentityListRequest) {
        if (ids) {
            // Who some ids are: Hydra and Keto only know the id of an identity
            const identities = await this.identityApi.listIdentities({ ids: [ids].flat(), pageSize: 100 });

            return { data: identities.map(toIdentity) };
        }

        const response = await this.identityApi.listIdentitiesRaw({
            pageSize: PAGE_SIZE,
            pageToken,
            previewCredentialsIdentifierSimilar: search || undefined,
        });
        const identities = await response.value();

        return { data: identities.map(toIdentity), nextPageToken: nextPageToken(response.raw) };
    }

    public async get(id: string) {
        return toIdentity(await this.identityApi.getIdentity({ id }));
    }

    public async create({ schemaId, traits }: IdentityCreate) {
        const identity = await this.identityApi.createIdentity({
            createIdentityBody: { schema_id: schemaId, traits },
        });

        return toIdentity(identity);
    }

    public async update(id: string, { traits, state }: IdentityUpdate) {
        // Patch instead of put: a put without them would erase metadata and credentials config
        const identity = await this.identityApi.patchIdentity({
            id,
            jsonPatch: [
                { op: 'replace', path: '/traits', value: traits },
                { op: 'replace', path: '/state', value: state },
            ],
        });

        return toIdentity(identity);
    }

    public async delete(id: string) {
        await this.identityApi.deleteIdentity({ id });
    }

    public async recoveryCode(id: string) {
        const recovery = await this.identityApi.createRecoveryCodeForIdentity({
            createRecoveryCodeForIdentityBody: { identity_id: id },
        });

        return {
            code: recovery.recovery_code,
            link: recovery.recovery_link,
            expiresAt: recovery.expires_at?.toISOString(),
        };
    }
}
