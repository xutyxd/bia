import { Component, inject, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { LlCheckbox } from '@litline/design/checkbox';
import { LlError, LlFormField, LlLabel } from '@litline/design/form-field';
import { LlInput } from '@litline/design/input';

import { createIdentityForm } from '../../functions/identity-form.function';
import { IIdentityField } from '../../interfaces/identity-field.interface';

/** Inputs of the traits of an identity */
@Component({
    selector: 'app-identity-fields',
    imports: [LlCheckbox, LlError, LlFormField, LlInput, LlLabel, ReactiveFormsModule, TranslocoPipe],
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
