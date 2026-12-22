import { Injectable } from '@angular/core';

import { Translation, TranslocoLoader } from '@jsverse/transloco';

/** Translations are bundled (one hashed chunk per language), so the same loader works in server and browser */
@Injectable({ providedIn: 'root' })
export class AppTranslocoLoader implements TranslocoLoader {
    getTranslation(lang: string): Promise<Translation> {
        return import(`./i18n/${lang}.json`).then((translation) => translation.default);
    }
}
