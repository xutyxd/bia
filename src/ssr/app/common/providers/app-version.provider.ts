import { inject, InjectionToken, makeStateKey, REQUEST, TransferState } from '@angular/core';

const VERSION_STATE = makeStateKey<string>('APP_VERSION');

/**
 * Version of the running image (`APP_VERSION`, set by the Dockerfile), shown in the footer. The server reads it
 * and the browser receives it with the page; screens rendered only in the browser have none
 */
export const APP_VERSION = new InjectionToken<string>('APP_VERSION', {
    providedIn: 'root',
    factory: () => {
        const transferState = inject(TransferState);

        if (inject(REQUEST, { optional: true })) {
            const version = (typeof process === 'undefined' ? undefined : process.env['APP_VERSION']) ?? '';
            transferState.set(VERSION_STATE, version);

            return version;
        }

        return transferState.get(VERSION_STATE, '');
    },
});
