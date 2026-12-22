import { Flow, FlowError } from '../../../../package';

import { EFlowType } from '../enums/flow-type.enum';

export interface IFlowService {
    get: (type: EFlowType, id: string, cookie?: string) => Promise<Flow>;
    error: (id: string) => Promise<FlowError>;
    /** Kratos URL that starts a flow and redirects back to our screen */
    startUrl: (type: EFlowType, query: Record<string, unknown>) => string;
    /** Kratos URL that closes the session */
    logoutUrl: (cookie?: string) => Promise<string>;
}
