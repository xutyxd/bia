import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { DialogRef } from '@angular/cdk/dialog';

import { S84Button } from '@xutyxd/shell-84/button';
import { S84ButtonToggle, S84ButtonToggleGroup } from '@xutyxd/shell-84/button-toggle';
import { S84DialogActions, S84DialogClose, S84DialogContent, S84DialogHeader, S84DialogTitle } from '@xutyxd/shell-84/dialog';
import { S84FormField, S84Hint, S84Label } from '@xutyxd/shell-84/form-field';
import { S84Input } from '@xutyxd/shell-84/input';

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
        S84Button,
        S84DialogActions,
        S84DialogClose,
        S84DialogContent,
        S84DialogHeader, S84DialogTitle,
        S84FormField,
        S84Hint,
        S84Input,
        S84Label,
        S84ButtonToggle,
        S84ButtonToggleGroup,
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
