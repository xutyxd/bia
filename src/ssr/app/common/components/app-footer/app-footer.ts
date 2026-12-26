import { Component, inject, input } from '@angular/core';

import { LL_TOOLBAR } from '@litline/design/toolbar';

import { APP_VERSION } from '../../providers/app-version.provider';

/** Bottom of every screen: the version that runs */
@Component({
    selector: 'app-footer',
    imports: [...LL_TOOLBAR],
    template: `
        <ll-toolbar position="bottom" [maxWidth]="maxWidth()">
            <span class="ll-tabular">Bia @if (version(); as version) {v{{ version }}}</span>
            <span llToolbarSpacer></span>
            <ng-content />
        </ll-toolbar>
    `,
})
export class AppFooter {
    public readonly maxWidth = input('1080px');

    protected readonly version = inject(APP_VERSION);
}
