import { inject, makeStateKey, TransferState } from '@angular/core';
import { ResolveFn } from '@angular/router';

import { FlowError } from '@package';

import { CommonTokens } from '@common/common.tokens';

// Define cache key
const FLOW_ERROR = makeStateKey<FlowError | null>('FLOW_ERROR');

/** Error Kratos redirects with (`/error?id=`), or null when there is no detail to show */
export const flowErrorResolver: ResolveFn<FlowError | null> = async (route) => {
    const transferState = inject(TransferState);
    const authApi = inject(CommonTokens.AUTH_API);

    const id = route.queryParamMap.get('id');

    if (!id) {
        return null;
    }

    if (transferState.hasKey(FLOW_ERROR)) {
        return transferState.get(FLOW_ERROR, null);
    }

    const flowError = await authApi.selfService.error(id).catch(() => null);
    // Save for client
    transferState.set(FLOW_ERROR, flowError);

    return flowError;
};
