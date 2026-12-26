import { ApplicationConfig, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding, withViewTransitions } from '@angular/router';

import { provideTransloco } from '@jsverse/transloco';

import { provideLlTheme } from '@litline/design/core';

import { DEFAULT_LANGUAGE, LANGUAGES } from '@common/i18n/language.const';
import { provideLanguage } from '@common/i18n/language.provider';
import { provideLlIntlTranslations } from '@common/i18n/ll-intl.provider';
import { provideAuthApi } from '@common/providers/auth-api.provider';

import { routes } from './app.routes';
import { AppTranslocoLoader } from './transloco-loader';

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideRouter(routes, withComponentInputBinding(), withViewTransitions({ skipInitialTransition: true })),
        provideAuthApi(),
        // Resolvers move their data with TransferState
        provideClientHydration(withEventReplay()),
        // Follows the operating system until the user picks a scheme in the toolbar
        provideLlTheme({ app: 'bia', defaultMode: 'system', storageKey: 'bia-theme' }),
        provideTransloco({
            config: {
                availableLangs: [...LANGUAGES],
                defaultLang: DEFAULT_LANGUAGE,
                prodMode: !isDevMode(),
            },
            loader: AppTranslocoLoader,
        }),
        provideLanguage(),
        provideLlIntlTranslations(),
    ],
};
