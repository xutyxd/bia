import { Component, inject, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { S84Checkbox } from '@xutyxd/shell-84/checkbox';
import { S84Error, S84FormField, S84Label } from '@xutyxd/shell-84/form-field';
import { S84Input } from '@xutyxd/shell-84/input';

import { createIdentityForm } from '../../functions/identity-form.function';
import { IIdentityField } from '../../interfaces/identity-field.interface';

/** Inputs of the traits of an identity */
@Component({
    selector: 'app-identity-fields',
    imports: [S84Checkbox, S84Error, S84FormField, S84Input, S84Label, ReactiveFormsModule, TranslocoPipe],
    templateUrl: './identity-fields.html',
    styleUrl: './identity-fields.scss',
})
export class IdentityFields {
    private readonly transloco = inject(TranslocoService);

    public readonly fields = input.required<IIdentityField[]>();
    public readonly form = input.required<ReturnType<typeof createIdentityForm>>();

    /** Title of the schema (english) unless there is a translation for the trait */
    protected label({ key, title }: IIdentityField) {
        const translation = this.transloco.getTranslation(this.transloco.getActiveLang());

        return translation[`traits.${key.replaceAll('/', '.')}`] ?? title;
    }
}
