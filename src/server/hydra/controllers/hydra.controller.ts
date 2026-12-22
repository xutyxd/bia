import { inject, injectable } from 'inversify';

import { IHTTPController, IHTTPRoute } from '../../crosscutting/http-server/interfaces';

import { ClientTokens, IOAuth2ClientsController } from '../client';
import { IJsonWebKeysController, KeyTokens } from '../key';
import { ISubjectController, SubjectTokens } from '../subject';
import { ITokensController, TokenTokens } from '../token';
import { ITrustedJwtIssuersController, TrustTokens } from '../trust';

import { IHydraController } from '../interfaces/hydra.controller.interface';

/** Administration of Hydra: OAuth2 clients, consents, keys, trusted issuers and tokens */
@injectable()
export class HydraController implements IHydraController {
    public readonly path = '/hydra';
    public routes: IHTTPRoute[] = [];
    public subControllers: IHTTPController[];

    constructor(
        @inject(ClientTokens.IOAuth2ClientsController) readonly oauth2ClientsController: IOAuth2ClientsController,
        @inject(SubjectTokens.ISubjectController) readonly subjectController: ISubjectController,
        @inject(KeyTokens.IJsonWebKeysController) readonly jsonWebKeysController: IJsonWebKeysController,
        @inject(TrustTokens.ITrustedJwtIssuersController)
        readonly trustedJwtIssuersController: ITrustedJwtIssuersController,
        @inject(TokenTokens.ITokensController) readonly tokensController: ITokensController,
    ) {
        this.subControllers = [
            oauth2ClientsController,
            subjectController,
            jsonWebKeysController,
            trustedJwtIssuersController,
            tokensController,
        ];
    }
}
