import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LlFormField, LlLabel } from '@litline/design/form-field';
import { LlInput } from '@litline/design/input';

import { IdentityPicker } from '@admin/components/identity-picker/identity-picker';
import { IdentityRef } from '@admin/components/identity-ref/identity-ref';

import { SubjectConsents } from '../subject-consents/subject-consents';

import { MeService } from '../../../services/me.service';

/** Consents of a user: the user is chosen first, and kept in the url */
@Component({
    selector: 'app-consent-page',
    imports: [
        LlButton,
        LlFormField,
        LlInput,
        LlLabel,
        IdentityPicker,
        IdentityRef,
        SubjectConsents,
        TranslocoPipe,
    ],
    templateUrl: './consent-page.html',
})
export class ConsentPage {
    private readonly router = inject(Router);
    private readonly meService = inject(MeService);

    protected readonly canViewIdentities = computed(() => this.meService.can('identities:view'));

    /** Query param: id of the identity */
    public readonly subject = input<string>();

    protected pick(subject?: string) {
        this.router.navigate([], { queryParams: { subject: subject || undefined } });
    }
}
