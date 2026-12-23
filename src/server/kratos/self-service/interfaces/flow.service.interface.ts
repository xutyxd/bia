import { Flow, FlowError } from '../../../../package';
import { Language } from '../../../../ssr/app/common/i18n/language.const';

import { EFlowType } from '../enums/flow-type.enum';

export interface IFlowService {
    get: (type: EFlowType, id: string, cookie?: string) => Promise<Flow>;
    error: (id: string) => Promise<FlowError>;
    /** Kratos URL that starts a flow and redirects back to our screen. The language is the one of its emails */
    startUrl: (type: EFlowType, query: Record<string, unknown>, language: Language) => string;
    /** Kratos URL that closes the session */
    logoutUrl: (cookie?: string) => Promise<string>;
}
