import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { RecoveryCode } from '../../../../package';

import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { CreatedHTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { IdentityTokens } from '../identity.tokens';
import { IIdentityRecoveryCodeController, IIdentityService } from '../interfaces';

@injectable()
export class IdentityRecoveryCodeController implements IIdentityRecoveryCodeController {
    public readonly path = '/recovery-code';
    public routes: IHTTPRoute[];

    constructor(
        @inject(IdentityTokens.IIdentityService) private readonly identityService: IIdentityService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.POST,
                action: this.create.bind(this),
                path: '',
                audit: 'identity.recovery_code',
                // Only administrators: the code opens the account of anyone
            },
        ];
    }

    public async create(req: Request, res: Response) {
        let response: IHTTPResponse<RecoveryCode | BaseError>;
        const { identityId } = req.params as { identityId: string };

        try {
            const recoveryCode = await this.identityService.recoveryCode(identityId);
            response = new CreatedHTTPResponse(recoveryCode);
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
