import { Component, input, output } from '@angular/core';

import { S84_FORM_FIELD_DIRECTIVES } from '@xutyxd/shell-84/form-field';
import { S84Icon } from '@xutyxd/shell-84/icon';
import { S84Input } from '@xutyxd/shell-84/input';

/** Search box of the lists: emits what is written */
@Component({
    selector: 'app-search-field',
    imports: [...S84_FORM_FIELD_DIRECTIVES, S84Icon, S84Input],
    template: `
        <s84-form-field>
            <s84-icon s84Prefix [size]="18">search</s84-icon>
            <input
                s84Input
                type="search"
                autocomplete="off"
                [placeholder]="placeholder()"
                [attr.aria-label]="ariaLabel() || placeholder()"
                (input)="valueChange.emit($any($event.target).value)"
            />
        </s84-form-field>
    `,
})
export class SearchField {
    public readonly placeholder = input('');
    public readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
    public readonly valueChange = output<string>();
}
