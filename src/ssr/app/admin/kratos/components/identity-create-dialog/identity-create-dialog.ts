import { Component, computed, inject, linkedSignal, resource, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { DialogRef } from '@angular/cdk/dialog';

import { LlButton } from '@litline/design/button';
import { LlOption } from '@litline/design/core';
import { LlDialogActions, LlDialogClose, LlDialogContent, LlDialogHeader, LlDialogTitle } from '@litline/design/dialog';
import { LlFormField, LlLabel } from '@litline/design/form-field';
import { LlSelect } from '@litline/design/select';

import { Identity } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { ErrorTextService } from '@common/services/error-text.service';

import { identityFields } from '../../functions/identity-fields.function';
import { createIdentityForm, identityTraits } from '../../functions/identity-form.function';

import { IdentityFields } from '../identity-fields/identity-fields';

@Component({
    selector: 'app-identity-create-dialog',
    imports: [
        LlButton,
        LlDialogActions,
        LlDialogClose,
        LlDialogContent,
        LlDialogHeader, LlDialogTitle,
        LlFormField,
        LlLabel,
        LlOption,
        LlSelect,
        IdentityFields,
        TranslocoPipe,
    ],
    templateUrl: './identity-create-dialog.html',
    styleUrl: './identity-create-dialog.scss',
})
export class IdentityCreateDialog {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly dialogRef = inject<DialogRef<Identity>>(DialogRef);
    private readonly errorTextService = inject(ErrorTextService);

    private readonly schemasResource = resource({ loader: () => this.authApi.admin.kratos.schemas.list() });

    protected readonly loadError = this.schemasResource.error;
    protected readonly schemas = computed(() => (this.schemasResource.hasValue() ? this.schemasResource.value() : []));
    protected readonly schemaId = linkedSignal<unknown>(() => this.schemas()[0]?.id);

    protected readonly fields = computed(() => {
        const schema = this.schemas().find(({ id }) => id === this.schemaId());

        return schema ? identityFields(schema) : [];
    });
    protected readonly form = computed(() => createIdentityForm(this.fields()));

    protected readonly saving = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    protected async save(event: Event) {
        event.preventDefault();

        const form = this.form();
        form.markAllAsTouched();

        if (form.invalid || this.saving()) {
            return;
        }

        this.saving.set(true);
        this.error.set(undefined);

        try {
            const identity = await this.authApi.admin.kratos.identities.create({
                schemaId: this.schemaId() as string,
                traits: identityTraits(form),
            });
            this.dialogRef.close(identity);
        } catch (error) {
            this.error.set(this.errorTextService.get(error));
        } finally {
            this.saving.set(false);
        }
    }
}
