import { inject, Provider } from '@angular/core';

import { TranslocoService } from '@jsverse/transloco';

import { LlIntl } from '@litline/design/core';

/**
 * Texts of the components of Litline (close, show password, paginator...) in the language of the screens.
 * They are read when rendering, so they follow the active language of Transloco (`ll.*` keys).
 */
export function provideLlIntlTranslations(): Provider {
    return {
        provide: LlIntl,
        useFactory: () => {
            const transloco = inject(TranslocoService);
            const intl = new LlIntl();
            const texts = Object.keys(intl).filter(
                (key) => typeof intl[key as keyof LlIntl] === 'string',
            ) as (keyof LlIntl)[];

            for (const key of texts) {
                const fallback = intl[key] as string;
                Object.defineProperty(intl, key, {
                    get: () => {
                        const text = transloco.translate(`ll.${key}`);

                        return text === `ll.${key}` ? fallback : text;
                    },
                });
            }

            intl.otpDigitLabel = (index, length) =>
                transloco.translate('ll.otpDigitLabel', { index: index + 1, length });
            intl.partsLabel = (done, total) => transloco.translate('ll.partsLabel', { done, total });
            intl.rangeLabel = (page, pageSize, length) => {
                const start = Math.min(page * pageSize + 1, length);
                const end = Math.min((page + 1) * pageSize, length);

                return transloco.translate('ll.rangeLabel', { start, end, length });
            };

            return intl;
        },
    };
}
