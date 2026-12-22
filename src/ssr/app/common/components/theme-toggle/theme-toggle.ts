import { Component, inject } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84IconButton } from '@xutyxd/shell-84/button';
import { S84Theme } from '@xutyxd/shell-84/core';
import { S84Icon } from '@xutyxd/shell-84/icon';
import { S84Tooltip } from '@xutyxd/shell-84/tooltip';

/** Switches between the light and dark chassis. The choice is kept in the browser */
@Component({
    selector: 'app-theme-toggle',
    imports: [S84Icon, S84IconButton, S84Tooltip, TranslocoPipe],
    template: `
        <button
            s84-icon-button="text"
            size="sm"
            type="button"
            [s84Tooltip]="'header.theme' | transloco"
            [attr.aria-label]="'header.theme' | transloco"
            (click)="theme.toggle()"
        >
            <s84-icon>{{ theme.scheme() === 'dark' ? 'light_mode' : 'dark_mode' }}</s84-icon>
        </button>
    `,
})
export class ThemeToggle {
    protected readonly theme = inject(S84Theme);
}
