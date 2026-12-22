import { inject, makeStateKey, TransferState } from '@angular/core';
import { ResolveFn } from '@angular/router';

import { CommonTokens } from '@common/common.tokens';

import { IAccount } from '../interfaces/account.interface';

// Define cache key
const ACCOUNT = makeStateKey<IAccount>('ACCOUNT');

export const accountResolver: ResolveFn<IAccount> = async () => {
    const transferState = inject(TransferState);
    const authApi = inject(CommonTokens.AUTH_API);

    const cached = transferState.get(ACCOUNT, null);

    if (cached) {
        return cached;
    }

    const [me, sessions] = await Promise.all([
        authApi.me.get().catch(() => null),
        authApi.me.sessions().catch(() => null),
    ]);
    const account = { me, sessions };
    // Save for client
    transferState.set(ACCOUNT, account);

    return account;
};
