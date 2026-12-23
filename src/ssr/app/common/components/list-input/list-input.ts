import { afterNextRender, Component, ElementRef, inject, Injector, input, model } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Button, S84IconButton } from '@xutyxd/shell-84/button';
import { S84FormField } from '@xutyxd/shell-84/form-field';
import { S84Icon } from '@xutyxd/shell-84/icon';
import { S84Input } from '@xutyxd/shell-84/input';

/** List of texts that grows and shrinks, one input per item (urls, origins...) */
@Component({
    selector: 'app-list-input',
    imports: [S84Button, S84IconButton, S84FormField, S84Icon, S84Input, TranslocoPipe],
    templateUrl: './list-input.html',
    styleUrl: './list-input.scss',
})
export class ListInput {
    private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);

    public readonly value = model<string[]>([]);
    public readonly label = input.required<string>();
    public readonly hint = input<string>();
    public readonly disabled = input(false);
    public readonly placeholder = input('');
    public readonly type = input<'text' | 'url'>('url');

    protected change(index: number, event: Event) {
        const text = (event.target as HTMLInputElement).value;

        this.value.update((items) => items.map((item, position) => (position === index ? text : item)));
    }

    protected add() {
        this.value.update((items) => [...items, '']);
        // Ready to write in it
        afterNextRender(() => [...this.elementRef.nativeElement.querySelectorAll('input')].at(-1)?.focus(), {
            injector: this.injector,
        });
    }

    protected remove(index: number) {
        this.value.update((items) => items.filter((_, position) => position !== index));
    }
}
