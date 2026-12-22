import { randomBytes } from 'node:crypto';

import { inject, injectable } from 'inversify';

import { OAuth2Api } from '@ory/hydra-client-fetch';

import { OAuth2ClientInput } from '../../../../package';

import { nextPageToken } from '../../../crosscutting/ory/functions/next-page-token.function';

import { HydraTokens } from '../../hydra.tokens';

import { toHydraClient } from '../functions/to-hydra-client.function';
import { toOAuth2Client } from '../functions/to-oauth2-client.function';
import { IOAuth2ClientListRequest, IOAuth2ClientService } from '../interfaces';

const PAGE_SIZE = 25;

@injectable()
export class OAuth2ClientService implements IOAuth2ClientService {
    constructor(@inject(HydraTokens.OAuth2Api) private readonly oauth2Api: OAuth2Api) {}

    public async list({ clientName, owner, pageToken }: IOAuth2ClientListRequest) {
        const response = await this.oauth2Api.listOAuth2ClientsRaw({
            pageSize: PAGE_SIZE,
            pageToken,
            clientName: clientName || undefined,
            owner: owner || undefined,
        });
        const clients = await response.value();

        return { data: clients.map(toOAuth2Client), nextPageToken: nextPageToken(response.raw) };
    }

    public async get(clientId: string) {
        return toOAuth2Client(await this.oauth2Api.getOAuth2Client({ id: clientId }));
    }

    public async create(input: OAuth2ClientInput) {
        const client = await this.oauth2Api.createOAuth2Client({ oAuth2Client: toHydraClient(input) });

        // The only moment Hydra sends it: it keeps a hash
        return { client: toOAuth2Client(client), clientSecret: client.client_secret || undefined };
    }

    public async update(clientId: string, input: OAuth2ClientInput) {
        // Hydra replaces the whole client: what the BFF does not model (lifespans, contacts...) is kept from the current one
        const {
            client_secret: _secret,
            registration_access_token: _token,
            ...current
        } = await this.oauth2Api.getOAuth2Client({
            id: clientId,
        });
        // Without client_secret Hydra keeps the current one
        const client = await this.oauth2Api.setOAuth2Client({
            id: clientId,
            oAuth2Client: { ...current, ...toHydraClient(input), client_id: clientId },
        });

        return toOAuth2Client(client);
    }

    public async delete(clientId: string) {
        await this.oauth2Api.deleteOAuth2Client({ id: clientId });
    }

    public async rotateSecret(clientId: string) {
        const clientSecret = randomBytes(32).toString('base64url');
        await this.oauth2Api.patchOAuth2Client({
            id: clientId,
            jsonPatch: [{ op: 'replace', path: '/client_secret', value: clientSecret }],
        });

        return { clientSecret };
    }

    public async revokeTokens(clientId: string) {
        // Hydra answers 204 for any id: ask first so an unknown client is a 404
        await this.oauth2Api.getOAuth2Client({ id: clientId });
        await this.oauth2Api.deleteOAuth2Token({ clientId });
    }
}
