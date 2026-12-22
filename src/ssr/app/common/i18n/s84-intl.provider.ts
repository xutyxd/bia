import { inject, Provider } from '@angular/core';

import { TranslocoService } from '@jsverse/transloco';

import { S84Intl } from '@xutyxd/shell-84/core';

/**
 * Texts of the components of Shell 84 (close, show password, paginator...) in the language of the screens.
 * They are read when rendering, so they follow the active language of Transloco (`s84.*` keys).
 */
export function provideS84IntlTranslations(): Provider {
    return {
        provide: S84Intl,
        useFactory: () => {
            const transloco = inject(TranslocoService);
            const intl = new S84Intl();
            const texts = Object.keys(intl).filter(
                (key) => typeof intl[key as keyof S84Intl] === 'string',
            ) as (keyof S84Intl)[];

            for (const key of texts) {
                const fallback = intl[key] as string;
                Object.defineProperty(intl, key, {
                    get: () => {
                        const text = transloco.translate(`s84.${key}`);

                        return text === `s84.${key}` ? fallback : text;
                    },
                });
            }

            intl.otpDigitLabel = (index, length) =>
                transloco.translate('s84.otpDigitLabel', { index: index + 1, length });
            intl.rangeLabel = (page, pageSize, length) => {
                const start = Math.min(page * pageSize + 1, length);
                const end = Math.min((page + 1) * pageSize, length);

                return transloco.translate('s84.rangeLabel', { start, end, length });
            };

            return intl;
        },
    };
}
