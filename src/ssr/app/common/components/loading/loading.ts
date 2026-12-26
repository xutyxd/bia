import { Component } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

/** Something is on its way: the line runs. It waits a moment before showing, so quick answers do not blink */
@Component({
    selector: 'app-loading',
    imports: [TranslocoPipe],
    template: `<span class="app-visually-hidden">{{ 'common.loading' | transloco }}</span>`,
    styles: `
        :host {
            position: relative;
            display: block;
            height: 2px;
            margin-block: var(--ll-space-md);
            overflow: hidden;
            background: linear-gradient(var(--ll-seam), var(--ll-seam)) no-repeat center / 100% 1px;
            animation: ll-appear 240ms 160ms backwards;
        }

        :host::after {
            content: '';
            position: absolute;
            inset-block: 0;
            left: 0;
            width: 30%;
            background: var(--ll-app);
            animation: ll-line-run 1100ms cubic-bezier(0.5, 0, 0.5, 1) infinite alternate;
        }

        @media (prefers-reduced-motion: reduce) {
            :host {
                animation: none;
            }

            :host::after {
                width: 100%;
                animation: none;
            }
        }
    `,
    host: { role: 'status' },
})
export class Loading {}
