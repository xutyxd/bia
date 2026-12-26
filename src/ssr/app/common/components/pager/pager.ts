import { Component, computed, input, model, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LlIcon } from '@litline/design/icon';

/** Previous/next for token pagination. Ory only gives the next token, so previous ones are remembered here */
@Component({
    selector: 'app-pager',
    imports: [LlButton, LlIcon, TranslocoPipe],
    templateUrl: './pager.html',
    styleUrl: './pager.scss',
})
export class Pager {
    /** Token of the current page, undefined for the first one. Set it to undefined to start again */
    public readonly token = model<string | undefined>();
    public readonly nextToken = input<string | undefined>();

    private readonly previousTokens = signal<(string | undefined)[]>([]);

    protected readonly hasPrevious = computed(() => this.token() !== undefined);
    protected readonly visible = computed(() => this.hasPrevious() || !!this.nextToken());

    protected next() {
        const token = this.token();

        this.previousTokens.update((tokens) => (token === undefined ? [undefined] : [...tokens, token]));
        this.token.set(this.nextToken());
    }

    protected previous() {
        const token = this.previousTokens().at(-1);

        this.previousTokens.update((tokens) => tokens.slice(0, -1));
        this.token.set(token);
    }
}
