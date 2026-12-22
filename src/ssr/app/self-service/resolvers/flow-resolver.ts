import { inject, makeStateKey, TransferState } from '@angular/core';
import { ResolveFn } from '@angular/router';

import { Flow } from '@package';

import { CommonTokens } from '@common/common.tokens';

import { SelfServiceTokens } from '../self-service.tokens';

// Define cache key
const FLOW = makeStateKey<Flow | null>('FLOW');

/** Flow of the url (`?flow=`), or null when it expired or belongs to another browser */
export const flowResolver: ResolveFn<Flow | null> = async (route) => {
    const transferState = inject(TransferState);
    const authApi = inject(CommonTokens.AUTH_API);

    const type = route.data[SelfServiceTokens.TYPE];
    const id = route.queryParamMap.get('flow') ?? '';

    if (transferState.hasKey(FLOW)) {
        return transferState.get(FLOW, null);
    }

    const flow = await authApi.selfService.flow(type, id).catch(() => null);
    // Save for client
    transferState.set(FLOW, flow);

    return flow;
};
