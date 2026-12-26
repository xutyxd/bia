import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlBadge } from '@litline/design/badge';
import { LlButton } from '@litline/design/button';
import { LlMeter } from '@litline/design/meter';
import { LL_VIEWER } from '@litline/design/viewer';

import { Me, MeSessions } from '@package';

import { ISettingsCard } from '../../functions/settings-cards.function';

interface IProtection {
    /** Key of its name in the translations */
    key: string;
    active: boolean;
    /** Key of the text of its state */
    state: string;
    count?: number;
}

/** State of the account at a glance: what protects it, out of what this installation offers, and the last access */
@Component({
    selector: 'app-account-summary',
    imports: [...LL_VIEWER, DatePipe, LlBadge, LlButton, LlMeter, TranslocoPipe],
    templateUrl: './account-summary.html',
    styleUrl: './account-summary.scss',
})
export class AccountSummary {
    /** null when it could not be read */
    public readonly me = input.required<Me | null>();
    public readonly sessions = input.required<MeSessions | null>();
    /** Methods of the settings, with their state */
    public readonly cards = input.required<ISettingsCard[]>();

    protected readonly unverified = computed(() => this.me()?.addresses.find(({ verified }) => !verified));

    protected readonly protections = computed(() => {
        const protections: IProtection[] = [];
        const card = (group: string) => this.cards().find(({ form }) => form.group === group);

        if (this.me()?.addresses.length) {
            const verified = !this.unverified();

            protections.push({
                key: 'email',
                active: verified,
                state: `account.summary.${verified ? 'verified' : 'unverified'}`,
            });
        }

        for (const [group, key] of [
            ['totp', 'second_factor'],
            ['webauthn', 'webauthn'],
            ['passkey', 'passkey'],
            ['lookup_secret', 'lookup_secret'],
        ]) {
            const state = card(group)?.state;

            if (state) {
                const active = state.key === 'armed' || !!state.count;

                protections.push({ key, active, state: `account.state.${active ? state.key : 'off'}`, count: state.count });
            }
        }

        return protections;
    });

    protected readonly active = computed(() => this.protections().filter(({ active }) => active).length);

    /** Only the password stands between the account and anyone */
    protected readonly weak = computed(() => {
        const strong = this.protections().filter(({ key }) => ['second_factor', 'webauthn', 'passkey'].includes(key));

        return strong.length > 0 && !strong.some(({ active }) => active);
    });
}
