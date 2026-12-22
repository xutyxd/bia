import { inject, injectable } from 'inversify';

import { OAuth2Api } from '@ory/hydra-client-fetch';

import { TokenIntrospection } from '../../../../package';

import { HydraTokens } from '../../hydra.tokens';

import { toIntrospectedToken } from '../functions/to-introspected-token.function';
import { ITokenService } from '../interfaces';

@injectable()
export class TokenService implements ITokenService {
    constructor(@inject(HydraTokens.OAuth2Api) private readonly oauth2Api: OAuth2Api) {}

    public async introspect({ token, scope }: TokenIntrospection) {
        return toIntrospectedToken(await this.oauth2Api.introspectOAuth2Token({ token, scope: scope || undefined }));
    }
}
