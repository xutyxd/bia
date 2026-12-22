import { inject, injectable } from 'inversify';

import { JsonWebKey, OAuth2Api } from '@ory/hydra-client-fetch';

import { TrustedJwtIssuerCreate } from '../../../../package';

import { nextPageToken } from '../../../crosscutting/ory/functions/next-page-token.function';

import { HydraTokens } from '../../hydra.tokens';

import { toTrustedJwtIssuer } from '../functions/to-trusted-jwt-issuer.function';
import { ITrustedJwtIssuerListRequest, ITrustedJwtIssuerService } from '../interfaces';

const PAGE_SIZE = 25;
/** Members of a private key: an issuer is trusted with its public key only */
const PRIVATE = ['d', 'p', 'q', 'dp', 'dq', 'qi', 'k'];

@injectable()
export class TrustedJwtIssuerService implements ITrustedJwtIssuerService {
    constructor(@inject(HydraTokens.OAuth2Api) private readonly oauth2Api: OAuth2Api) {}

    public async list({ issuer, pageToken }: ITrustedJwtIssuerListRequest) {
        const response = await this.oauth2Api.listTrustedOAuth2JwtGrantIssuersRaw({
            pageSize: PAGE_SIZE,
            pageToken,
            issuer: issuer || undefined,
        });
        const issuers = await response.value();

        return { data: issuers.map(toTrustedJwtIssuer), nextPageToken: nextPageToken(response.raw) };
    }

    public async get(id: string) {
        return toTrustedJwtIssuer(await this.oauth2Api.getTrustedOAuth2JwtGrantIssuer({ id }));
    }

    public async create({ issuer, subject, allowAnySubject, scope, expiresAt, jwk }: TrustedJwtIssuerCreate) {
        const publicKey = Object.fromEntries(Object.entries(jwk).filter(([key]) => !PRIVATE.includes(key)));
        const trusted = await this.oauth2Api.trustOAuth2JwtGrantIssuer({
            trustOAuth2JwtGrantIssuer: {
                issuer,
                subject: allowAnySubject ? undefined : subject,
                allow_any_subject: allowAnySubject === true,
                scope,
                expires_at: new Date(expiresAt),
                jwk: publicKey as unknown as JsonWebKey,
            },
        });

        return toTrustedJwtIssuer(trusted);
    }

    public async delete(id: string) {
        await this.oauth2Api.deleteTrustedOAuth2JwtGrantIssuer({ id });
    }
}
