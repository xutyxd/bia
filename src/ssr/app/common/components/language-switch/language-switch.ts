import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

import { TranslocoPipe } from '@jsverse/transloco';

import { LANGUAGE_PARAM, LANGUAGES } from '../../i18n/language.const';
import { APP_LANGUAGE } from '../../i18n/language.provider';

/**
 * Links to the same screen in each language. The server keeps the choice in a cookie and sends back here,
 * so it also works in the forms of Kratos without JavaScript
 */
@Component({
    selector: 'app-language-switch',
    imports: [TranslocoPipe],
    templateUrl: './language-switch.html',
    styleUrl: './language-switch.scss',
})
export class LanguageSwitch {
    private readonly router = inject(Router);

    protected readonly current = inject(APP_LANGUAGE);

    private readonly url = toSignal(
        this.router.events.pipe(
            filter((event) => event instanceof NavigationEnd),
            map(() => this.router.url),
        ),
        { initialValue: this.router.url },
    );

    protected readonly links = computed(() => {
        const url = new URL(this.url(), 'http://localhost');

        return LANGUAGES.map((language) => {
            url.searchParams.set(LANGUAGE_PARAM, language);

            return { language, href: `${url.pathname}${url.search}` };
        });
    });
}
