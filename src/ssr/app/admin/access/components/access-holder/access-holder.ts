import { Component, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Badge } from '@xutyxd/shell-84/badge';

import { AccessHolder as Holder } from '@package';

/** Who has something: a person, a profile or any other subject of Keto */
@Component({
    selector: 'app-access-holder',
    imports: [S84Badge, TranslocoPipe],
    template: `
        @if (holder().identity; as identity) {
            <s84-badge color="neutral" [title]="identity.id">{{ identity.name ?? identity.id }}</s84-badge>
        } @else if (holder().profile; as profile) {
            <s84-badge color="tertiary">{{ 'admin.access.profile_badge' | transloco: { name: profile } }}</s84-badge>
        } @else {
            <s84-badge color="secondary" [title]="'admin.access.subject_hint' | transloco">{{
                holder().subject
            }}</s84-badge>
        }
    `,
})
export class AccessHolder {
    public readonly holder = input.required<Holder>();
}
