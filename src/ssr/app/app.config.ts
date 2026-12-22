import { ApplicationConfig, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { provideTransloco } from '@jsverse/transloco';

import { provideS84Theme } from '@xutyxd/shell-84/core';

import { DEFAULT_LANGUAGE, LANGUAGES } from '@common/i18n/language.const';
import { provideLanguage } from '@common/i18n/language.provider';
import { provideS84IntlTranslations } from '@common/i18n/s84-intl.provider';
import { provideAuthApi } from '@common/providers/auth-api.provider';

import { routes } from './app.routes';
import { AppTranslocoLoader } from './transloco-loader';

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideRouter(routes, withComponentInputBinding()),
        provideAuthApi(),
        // Resolvers move their data with TransferState
        provideClientHydration(withEventReplay()),
        // Follows the operating system until the user picks a scheme in the toolbar
        provideS84Theme({ defaultMode: 'system', storageKey: 'bia-theme' }),
        provideTransloco({
            config: {
                availableLangs: [...LANGUAGES],
                defaultLang: DEFAULT_LANGUAGE,
                prodMode: !isDevMode(),
            },
            loader: AppTranslocoLoader,
        }),
        provideLanguage(),
        provideS84IntlTranslations(),
    ],
};
