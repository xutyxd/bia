import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Badge } from '@xutyxd/shell-84/badge';
import { S84Button } from '@xutyxd/shell-84/button';
import { S84_CARD } from '@xutyxd/shell-84/card';

import { Me, MeSessions } from '@package';

/** State of the account at a glance */
@Component({
    selector: 'app-account-summary',
    imports: [...S84_CARD, DatePipe, S84Badge, S84Button, TranslocoPipe],
    templateUrl: './account-summary.html',
    styleUrl: './account-summary.scss',
})
export class AccountSummary {
    public readonly me = input.required<Me>();
    public readonly sessions = input.required<MeSessions | null>();

    /** Address to verify, or any of them when there is nothing to do */
    protected readonly address = computed(() => {
        const { addresses } = this.me();

        return addresses.find(({ verified }) => !verified) ?? addresses.at(0);
    });
}
