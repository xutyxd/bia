import { inject, injectable } from 'inversify';

import { FrontendApi } from '@ory/kratos-client-fetch';

import { Language, LANGUAGE_PARAM } from '../../../../ssr/app/common/i18n/language.const';
import { CommonTokens, IEnvironmentService } from '../../../crosscutting/common';
import { KratosTokens } from '../../kratos.tokens';

import { EFlowType } from '../enums/flow-type.enum';
import { toFlow } from '../functions/to-flow.function';
import { IFlowService } from '../interfaces/flow.service.interface';

/** Query params Kratos understands when a flow starts. Kratos validates return_to with its allowed_return_urls */
const START_PARAMS = ['aal', 'login_challenge', 'refresh', 'return_to', 'via'];

@injectable()
export class FlowService implements IFlowService {
    constructor(
        @inject(CommonTokens.IEnvironmentService)
        private readonly environment: Pick<IEnvironmentService, 'kratosBrowserUrl' | 'publicUrl'>,
        @inject(KratosTokens.FrontendApi) private readonly frontendApi: FrontendApi,
    ) {}

    public async get(type: EFlowType, id: string, cookie?: string) {
        const request = { id, cookie };

        switch (type) {
            case EFlowType.LOGIN:
                return toFlow(await this.frontendApi.getLoginFlow(request));

            case EFlowType.REGISTRATION:
                return toFlow(await this.frontendApi.getRegistrationFlow(request));

            case EFlowType.RECOVERY:
                return toFlow(await this.frontendApi.getRecoveryFlow(request));

            case EFlowType.VERIFICATION:
                return toFlow(await this.frontendApi.getVerificationFlow(request));

            case EFlowType.SETTINGS:
                return toFlow(await this.frontendApi.getSettingsFlow(request));
        }
    }

    public async error(id: string) {
        const flowError = await this.frontendApi.getFlowError({ id });
        const error = (flowError.error || {}) as { code?: number; message?: string; reason?: string };

        return {
            id: flowError.id,
            code: error.code,
            message: error.message || 'Unknown error',
            reason: error.reason,
        };
    }

    public startUrl(type: EFlowType, query: Record<string, unknown>, language: Language) {
        const params = START_PARAMS.filter((key) => typeof query[key] === 'string').map((key) => [
            key,
            query[key] as string,
        ]);
        // Kratos ignores it, but keeps the address of the flow: the templates of its emails read the language there
        const search = new URLSearchParams([...params, [LANGUAGE_PARAM, language]]);

        return `${this.environment.kratosBrowserUrl}/self-service/${type}/browser?${search}`;
    }

    public async logoutUrl(cookie?: string) {
        const flow = await this.frontendApi.createBrowserLogoutFlow({
            cookie,
            returnTo: `${this.environment.publicUrl}/login`,
        });

        return flow.logout_url;
    }
}
