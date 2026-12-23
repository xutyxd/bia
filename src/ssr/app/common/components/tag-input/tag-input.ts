import { Component, input, model } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Icon } from '@xutyxd/shell-84/icon';

let nextId = 0;

/** Words as tags (scopes, audiences): Enter, comma or space adds what is written */
@Component({
    selector: 'app-tag-input',
    imports: [S84Icon, TranslocoPipe],
    templateUrl: './tag-input.html',
    styleUrl: './tag-input.scss',
})
export class TagInput {
    public readonly value = model<string[]>([]);
    public readonly label = input.required<string>();
    public readonly hint = input<string>();
    public readonly disabled = input(false);
    public readonly placeholder = input('');
    /** Usual values, offered while writing */
    public readonly suggestions = input<string[]>([]);

    protected readonly inputId = `tag-input-${nextId++}`;
    protected readonly listId = `${this.inputId}-list`;

    protected keydown(event: KeyboardEvent, field: HTMLInputElement) {
        if (event.key === 'Enter' || event.key === ',' || event.key === ' ') {
            // Never submits the form: Enter only adds
            event.preventDefault();
            this.commit(field);
        } else if (event.key === 'Backspace' && !field.value) {
            this.value.update((tags) => tags.slice(0, -1));
        }
    }

    protected commit(field: HTMLInputElement) {
        const tags = field.value.split(/[\s,]+/).filter(Boolean);

        if (tags.length) {
            this.value.update((current) => [...new Set([...current, ...tags])]);
            field.value = '';
        }
    }

    protected remove(tag: string) {
        this.value.update((tags) => tags.filter((item) => item !== tag));
    }
}
