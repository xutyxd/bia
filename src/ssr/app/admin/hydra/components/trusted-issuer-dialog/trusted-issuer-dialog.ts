import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { DialogRef } from '@angular/cdk/dialog';

import { LlButton } from '@litline/design/button';
import { LlButtonToggle, LlButtonToggleGroup } from '@litline/design/button-toggle';
import { LlDialogActions, LlDialogClose, LlDialogContent, LlDialogHeader, LlDialogTitle } from '@litline/design/dialog';
import { LlFormField, LlHint, LlLabel } from '@litline/design/form-field';
import { LlInput } from '@litline/design/input';

import { TrustedJwtIssuer, TrustedJwtIssuerCreate } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { TagInput } from '@common/components/tag-input/tag-input';
import { parseJsonObject } from '@common/functions/parse-json.function';
import { ErrorTextService } from '@common/services/error-text.service';

/** A year from now, as datetime-local wants it */
function nextYear() {
    const date = new Date();
    date.setFullYear(date.getFullYear() + 1);
    // Local time, as the input shows it and new Date() reads it back
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());

    return date.toISOString().slice(0, 16);
}

@Component({
    selector: 'app-trusted-issuer-dialog',
    imports: [
        LlButton,
        LlDialogActions,
        LlDialogClose,
        LlDialogContent,
        LlDialogHeader, LlDialogTitle,
        LlFormField,
        LlHint,
        LlInput,
        LlLabel,
        LlButtonToggle,
        LlButtonToggleGroup,
        FormsModule,
        TagInput,
        TranslocoPipe,
    ],
    templateUrl: './trusted-issuer-dialog.html',
    styleUrl: './trusted-issuer-dialog.scss',
})
export class TrustedIssuerDialog {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly dialogRef = inject<DialogRef<TrustedJwtIssuer>>(DialogRef);
    private readonly errorTextService = inject(ErrorTextService);
    private readonly transloco = inject(TranslocoService);

    protected readonly draft = {
        issuer: '',
        subjectMode: 'one' as 'one' | 'any',
        subject: '',
        scope: [] as string[],
        expiresAt: nextYear(),
        jwk: '',
    };

    protected readonly saving = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    protected async save(event: Event) {
        event.preventDefault();

        if (this.saving()) {
            return;
        }

        this.saving.set(true);
        this.error.set(undefined);

        try {
            const { issuer, subjectMode, subject, scope, expiresAt, jwk } = this.draft;
            const key = parseJsonObject(jwk);

            if (!key) {
                throw new SyntaxError('Missing key');
            }

            const trusted = await this.authApi.admin.hydra.trustedIssuers.create({
                issuer: issuer.trim(),
                subject: subjectMode === 'one' ? subject.trim() : undefined,
                allowAnySubject: subjectMode === 'any',
                scope,
                expiresAt: new Date(expiresAt).toISOString(),
                jwk: key as TrustedJwtIssuerCreate['jwk'],
            });
            this.dialogRef.close(trusted);
        } catch (error) {
            this.error.set(
                error instanceof SyntaxError
                    ? this.transloco.translate('admin.hydra.trust.invalid_key')
                    : this.errorTextService.get(error),
            );
        } finally {
            this.saving.set(false);
        }
    }
}
