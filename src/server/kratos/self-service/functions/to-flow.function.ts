import { UiContainer } from '@ory/kratos-client-fetch';

import { Flow } from '../../../../package';

import { toFlowMessage } from './to-flow-message.function';
import { toFlowNode } from './to-flow-node.function';

/** What every kind of Kratos flow has in common */
interface IKratosFlow {
    id: string;
    ui: UiContainer;
    return_to?: string;
    issued_at?: Date;
    expires_at?: Date;
    state?: unknown;
    requested_aal?: string;
    refresh?: boolean;
}

export function toFlow({ id, ui, return_to, issued_at, expires_at, state, requested_aal, refresh }: IKratosFlow): Flow {
    return {
        id,
        action: ui.action,
        method: ui.method,
        returnTo: return_to,
        issuedAt: issued_at && new Date(issued_at).toISOString(),
        expiresAt: expires_at && new Date(expires_at).toISOString(),
        state: typeof state === 'string' ? state : undefined,
        requestedAal: requested_aal,
        refresh,
        messages: (ui.messages || []).map(toFlowMessage),
        nodes: ui.nodes.map(toFlowNode),
    };
}
