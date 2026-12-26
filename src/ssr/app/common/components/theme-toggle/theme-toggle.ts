import { Component, inject } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlIconButton } from '@litline/design/button';
import { LlTheme } from '@litline/design/core';
import { LlIcon } from '@litline/design/icon';
import { LlTooltip } from '@litline/design/tooltip';

/** Switches between day and night. The choice is kept in the browser */
@Component({
    selector: 'app-theme-toggle',
    imports: [LlIcon, LlIconButton, LlTooltip, TranslocoPipe],
    template: `
        <button
            ll-icon-button="text"
            type="button"
            [llTooltip]="'header.theme' | transloco"
            [attr.aria-label]="'header.theme' | transloco"
            (click)="theme.toggle()"
        >
            <ll-icon class="theme-toggle" [class.theme-toggle--night]="theme.scheme() === 'dark'">{{
                theme.scheme() === 'dark' ? 'light_mode' : 'dark_mode'
            }}</ll-icon>
        </button>
    `,
    styles: `
        .theme-toggle {
            transition: rotate var(--ll-motion-line);

            &--night {
                rotate: 90deg;
            }
        }

        @media (prefers-reduced-motion: reduce) {
            .theme-toggle {
                transition: none;
            }
        }
    `,
})
export class ThemeToggle {
    protected readonly theme = inject(LlTheme);
}
