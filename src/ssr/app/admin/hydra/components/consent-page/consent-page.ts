import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Button } from '@xutyxd/shell-84/button';
import { S84_CARD } from '@xutyxd/shell-84/card';

import { Identity } from '@package';

import { IdentityPicker } from '@admin/components/identity-picker/identity-picker';
import { IdentityRef } from '@admin/components/identity-ref/identity-ref';

import { SubjectConsents } from '../subject-consents/subject-consents';

/** Consents of a user: the user is chosen first, and kept in the url */
@Component({
    selector: 'app-consent-page',
    imports: [S84Button, ...S84_CARD, IdentityPicker, IdentityRef, SubjectConsents, TranslocoPipe],
    templateUrl: './consent-page.html',
})
export class ConsentPage {
    private readonly router = inject(Router);

    /** Query param: id of the identity */
    public readonly subject = input<string>();

    protected pick(subject?: Identity) {
        this.router.navigate([], { queryParams: { subject: subject?.id } });
    }
}
