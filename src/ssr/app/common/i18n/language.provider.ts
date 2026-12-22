import { isPlatformServer, registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import {
    DOCUMENT,
    EnvironmentProviders,
    inject,
    InjectionToken,
    LOCALE_ID,
    makeEnvironmentProviders,
    makeStateKey,
    PLATFORM_ID,
    provideAppInitializer,
    REQUEST,
    TransferState,
} from '@angular/core';

import { TranslocoService } from '@jsverse/transloco';

import { DEFAULT_LANGUAGE, Language } from './language.const';
import { pickLanguage } from './pick-language.function';

registerLocaleData(localeEs);

const LANGUAGE_STATE = makeStateKey<Language>('LANGUAGE');

/** Language of the screens for this request */
export const APP_LANGUAGE = new InjectionToken<Language>('APP_LANGUAGE', {
    providedIn: 'root',
    factory: () => {
        const transferState = inject(TransferState);
        const request = inject(REQUEST, { optional: true });

        // Server: the cookie of the selector or the browser languages. The browser takes the same one
        if (request) {
            const language = pickLanguage(request.headers.get('cookie'), request.headers.get('accept-language'));
            transferState.set(LANGUAGE_STATE, language);

            return language;
        }

        // Server without a request: the build, while it reads the routes
        if (isPlatformServer(inject(PLATFORM_ID))) {
            return DEFAULT_LANGUAGE;
        }

        // Screens rendered only in the browser (administration) decide there
        const { cookie, defaultView } = inject(DOCUMENT);

        return transferState.get(LANGUAGE_STATE, null) ?? pickLanguage(cookie, defaultView?.navigator.languages.join(','));
    },
});

/** Activates the language in Transloco, dates and numbers (LOCALE_ID) and `<html lang>` */
export function provideLanguage(): EnvironmentProviders {
    return makeEnvironmentProviders([
        { provide: LOCALE_ID, useFactory: () => inject(APP_LANGUAGE) },
        provideAppInitializer(() => {
            const language = inject(APP_LANGUAGE);
            inject(DOCUMENT).documentElement.lang = language;
            inject(TranslocoService).setActiveLang(language);
        }),
    ]);
}
