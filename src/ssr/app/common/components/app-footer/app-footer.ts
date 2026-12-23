import { Component, inject, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84_TOOLBAR } from '@xutyxd/shell-84/toolbar';

import { APP_VERSION } from '../../providers/app-version.provider';

/** Bottom strip of every screen: what it is and the version that runs */
@Component({
    selector: 'app-footer',
    imports: [...S84_TOOLBAR, TranslocoPipe],
    template: `
        <s84-toolbar position="bottom" [maxWidth]="maxWidth()">
            <span class="s84-code-sm bia-muted">{{ 'footer.product' | transloco }}</span>
            <span s84ToolbarSpacer></span>
            @if (version(); as version) {
                <span class="s84-code-sm bia-muted s84-tabular">BIA v{{ version }}</span>
            }
        </s84-toolbar>
    `,
})
export class AppFooter {
    public readonly maxWidth = input('1040px');

    protected readonly version = inject(APP_VERSION);
}
