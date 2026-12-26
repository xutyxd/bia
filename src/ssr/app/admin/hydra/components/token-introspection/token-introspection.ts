import { DatePipe, JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlBadge } from '@litline/design/badge';
import { LlButton } from '@litline/design/button';
import { LlFormField, LlHint, LlLabel } from '@litline/design/form-field';
import { LlInput } from '@litline/design/input';
import { LlTag } from '@litline/design/tag';

import { IntrospectedToken } from '@package';

import { IdentityRef } from '@admin/components/identity-ref/identity-ref';
import { CommonTokens } from '@common/common.tokens';
import { ErrorTextService } from '@common/services/error-text.service';

/** What Hydra knows of a token. The token is sent in the body and never kept */
@Component({
    selector: 'app-token-introspection',
    imports: [
        LlTag,
        LlBadge,
        LlButton,
        LlFormField,
        LlHint,
        LlInput,
        LlLabel,
        DatePipe,
        FormsModule,
        IdentityRef,
        JsonPipe,
        RouterLink,
        TranslocoPipe,
    ],
    templateUrl: './token-introspection.html',
})
export class TokenIntrospection {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly errorTextService = inject(ErrorTextService);

    protected readonly draft = { token: '', scope: '' };
    protected readonly result = signal<IntrospectedToken | undefined>(undefined);
    protected readonly busy = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    protected async introspect(event: Event) {
        event.preventDefault();

        const token = this.draft.token.trim();

        if (!token || this.busy()) {
            return;
        }

        this.busy.set(true);
        this.error.set(undefined);
        this.result.set(undefined);

        try {
            this.result.set(
                await this.authApi.admin.hydra.tokens.introspect({
                    token,
                    scope: this.draft.scope.trim() || undefined,
                }),
            );
        } catch (error) {
            this.error.set(this.errorTextService.get(error));
        } finally {
            this.busy.set(false);
        }
    }
}
