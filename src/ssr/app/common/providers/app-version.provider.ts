import { isPlatformBrowser } from '@angular/common';
import {
    inject,
    InjectionToken,
    makeStateKey,
    PLATFORM_ID,
    REQUEST,
    Signal,
    signal,
    TransferState,
} from '@angular/core';

import { CommonTokens } from '../common.tokens';

export const VERSION_STATE = makeStateKey<string>('APP_VERSION');

/**
 * Version of the running image (`APP_VERSION`, set by the Dockerfile), shown in the footer. The server reads it
 * and the browser receives it with the page. The screens rendered only in the browser (administration) ask the API
 */
export const APP_VERSION = new InjectionToken<Signal<string>>('APP_VERSION', {
    providedIn: 'root',
    factory: () => {
        const transferState = inject(TransferState);

        if (inject(REQUEST, { optional: true })) {
            const version = (typeof process === 'undefined' ? undefined : process.env['APP_VERSION']) ?? '';
            transferState.set(VERSION_STATE, version);

            return signal(version);
        }

        const version = signal(transferState.get(VERSION_STATE, ''));

        if (!transferState.hasKey(VERSION_STATE) && isPlatformBrowser(inject(PLATFORM_ID))) {
            inject(CommonTokens.AUTH_API)
                .healthCheck()
                .then((health) => version.set(health.version ?? ''))
                // Only informative: without it the footer is shown as before
                .catch(() => undefined);
        }

        return version.asReadonly();
    },
});
