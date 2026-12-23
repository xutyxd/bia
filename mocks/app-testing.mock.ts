import { EnvironmentProviders, importProvidersFrom, LOCALE_ID, Provider } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { TranslocoTestingModule } from '@jsverse/transloco';

import { CommonTokens } from '@common/common.tokens';
import { APP_LANGUAGE } from '@common/i18n/language.provider';

import es from '../src/ssr/app/i18n/es.json';

import { MeService } from '@admin/services/me.service';

import { getAuthApi } from './auth-api.mock';
import { getMeService } from './me-service.mock';

/** What app.config.ts provides, with a fake client of the API and an administrator */
export function provideAppTesting(authApi = getAuthApi()): (EnvironmentProviders | Provider)[] {
    return [
        provideRouter([], withComponentInputBinding()),
        { provide: CommonTokens.AUTH_API, useValue: authApi },
        { provide: MeService, useFactory: () => getMeService() },
        importProvidersFrom(
            TranslocoTestingModule.forRoot({
                langs: { es },
                translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
                preloadLangs: true,
            }),
        ),
        { provide: APP_LANGUAGE, useValue: 'es' },
        { provide: LOCALE_ID, useValue: 'es' },
    ];
}
