import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Badge } from '@xutyxd/shell-84/badge';
import { S84Button } from '@xutyxd/shell-84/button';
import { S84_CARD } from '@xutyxd/shell-84/card';
import { S84Icon } from '@xutyxd/shell-84/icon';
import { S84_TABS } from '@xutyxd/shell-84/tabs';

import { Flow } from '@package';

import { AppFooter } from '@common/components/app-footer/app-footer';
import { AppHeader } from '@common/components/app-header/app-header';
import { identityName } from '@common/functions/identity-name.function';

import { FlowExpired } from '../../../self-service/components/flow-expired/flow-expired';
import { FlowForm } from '../../../self-service/components/flow-form/flow-form';
import { FlowMessages } from '../../../self-service/components/flow-messages/flow-messages';
import { SelfServiceTokens } from '../../../self-service/self-service.tokens';

import { AccountTokens } from '../../account.tokens';
import { displayName } from '../../functions/display-name.function';
import { settingsCards, SettingsTab } from '../../functions/settings-cards.function';
import { IAccount } from '../../interfaces/account.interface';

import { AccountSessions } from '../account-sessions/account-sessions';
import { AccountSummary } from '../account-summary/account-summary';

const TABS: SettingsTab[] = ['security', 'profile', 'passkeys'];

/** Console of the user: the forms of the settings flow of Kratos, the state of the account and its sessions */
@Component({
    selector: 'app-account-page',
    imports: [
        ...S84_CARD,
        ...S84_TABS,
        AccountSessions,
        AccountSummary,
        AppFooter,
        AppHeader,
        FlowExpired,
        FlowForm,
        FlowMessages,
        S84Badge,
        S84Button,
        S84Icon,
        TranslocoPipe,
    ],
    templateUrl: './account-page.html',
    styleUrl: './account-page.scss',
})
export class AccountPage {
    private readonly data = inject(ActivatedRoute).snapshot.data;
    private readonly account: IAccount = this.data[AccountTokens.ACCOUNT];

    protected readonly flow: Flow | null = this.data[SelfServiceTokens.FLOW];
    protected readonly me = this.account.me;
    protected readonly sessions = signal(this.account.sessions);

    protected readonly name = this.me && displayName(this.me);
    protected readonly identifier = this.me && identityName(this.me);

    /** Assurance level of the current session: AAL2 when a second factor was used */
    protected readonly aal = computed(() => this.sessions()?.current.aal?.toUpperCase());

    private readonly cards = this.flow ? settingsCards(this.flow) : [];

    /** Tabs with something in them, each one with its cards */
    protected readonly tabs = TABS.map((tab) => ({ tab, cards: this.cards.filter((card) => card.tab === tab) })).filter(
        ({ tab, cards }) => tab !== 'passkeys' || cards.length,
    );

    /** Opens the tab of the form the user just submitted, so its result is in sight */
    protected readonly selectedTab = signal(
        Math.max(
            0,
            this.tabs.findIndex(({ cards }) => cards.some(({ touched }) => touched)),
        ),
    );

    /** Number of passkeys, for the label of their tab */
    protected readonly passkeys = this.cards.find(({ form }) => form.group === 'passkey')?.state?.count ?? 0;
}
