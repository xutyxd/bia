import { Component, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlTag } from '@litline/design/tag';

import { AccessHolder as Holder } from '@package';

/** Who has something: a person, a profile or any other subject of Keto */
@Component({
    selector: 'app-access-holder',
    imports: [LlTag, TranslocoPipe],
    template: `
        @if (holder().identity; as identity) {
            <ll-tag size="sm" [title]="identity.id">{{ identity.name ?? identity.id }}</ll-tag>
        } @else if (holder().profile; as profile) {
            <ll-tag size="sm">{{ 'admin.access.profile_badge' | transloco: { name: profile } }}</ll-tag>
        } @else {
            <ll-tag size="sm" [title]="'admin.access.subject_hint' | transloco">{{
                holder().subject
            }}</ll-tag>
        }
    `,
})
export class AccessHolder {
    public readonly holder = input.required<Holder>();
}
