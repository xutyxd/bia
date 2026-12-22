import { Component, computed, inject, linkedSignal, resource, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { DialogRef } from '@angular/cdk/dialog';

import { S84Button } from '@xutyxd/shell-84/button';
import { S84Option } from '@xutyxd/shell-84/core';
import { S84DialogActions, S84DialogClose, S84DialogContent, S84DialogHeader, S84DialogTitle } from '@xutyxd/shell-84/dialog';
import { S84FormField, S84Label } from '@xutyxd/shell-84/form-field';
import { S84Select } from '@xutyxd/shell-84/select';

import { Identity } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { ErrorTextService } from '@common/services/error-text.service';

import { identityFields } from '../../functions/identity-fields.function';
import { createIdentityForm, identityTraits } from '../../functions/identity-form.function';

import { IdentityFields } from '../identity-fields/identity-fields';

@Component({
    selector: 'app-identity-create-dialog',
    imports: [
        S84Button,
        S84DialogActions,
        S84DialogClose,
        S84DialogContent,
        S84DialogHeader, S84DialogTitle,
        S84FormField,
        S84Label,
        S84Option,
        S84Select,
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
