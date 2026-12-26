import { Component, input, output } from '@angular/core';

import { LL_FORM_FIELD_DIRECTIVES } from '@litline/design/form-field';
import { LlIcon } from '@litline/design/icon';
import { LlInput } from '@litline/design/input';

/** Search box of the lists: emits what is written */
@Component({
    selector: 'app-search-field',
    imports: [...LL_FORM_FIELD_DIRECTIVES, LlIcon, LlInput],
    template: `
        <ll-form-field>
            <ll-icon llPrefix [size]="18">search</ll-icon>
            <input
                llInput
                type="search"
                autocomplete="off"
                [placeholder]="placeholder()"
                [attr.aria-label]="ariaLabel() || placeholder()"
                (input)="valueChange.emit($any($event.target).value)"
            />
        </ll-form-field>
    `,
})
export class SearchField {
    public readonly placeholder = input('');
    public readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
    public readonly valueChange = output<string>();
}
