import { Component, computed, inject, linkedSignal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Button } from '@xutyxd/shell-84/button';
import { S84Icon } from '@xutyxd/shell-84/icon';
import { S84_LIST } from '@xutyxd/shell-84/list';
import { S84_SIDENAV, s84BreakpointMatches } from '@xutyxd/shell-84/sidenav';

import { AppFooter } from '@common/components/app-footer/app-footer';
import { AppHeader } from '@common/components/app-header/app-header';
import { identityName } from '@common/functions/identity-name.function';

import { MeService } from '../../services/me.service';

@Component({
    selector: 'app-admin-layout',
    imports: [
        ...S84_LIST,
        ...S84_SIDENAV,
        AppFooter,
        AppHeader,
        RouterLink,
        RouterLinkActive,
        RouterOutlet,
        S84Button,
        S84Icon,
        TranslocoPipe,
    ],
    templateUrl: './admin-layout.html',
    styleUrl: './admin-layout.scss',
})
export class AdminLayout {
    private readonly meService = inject(MeService);

    /** On narrow screens the menu is a drawer over the content, closed until asked for */
    protected readonly narrow = s84BreakpointMatches();
    protected readonly opened = linkedSignal(() => !this.narrow());

    /** One group per product of Ory */
    protected readonly menu = [
        {
            group: 'kratos',
            code: 'K',
            items: [
                { path: 'kratos/identities', label: 'identities', icon: 'group' },
                { path: 'kratos/sessions', label: 'sessions', icon: 'computer' },
                { path: 'kratos/messages', label: 'messages', icon: 'mail' },
            ],
        },
        {
            group: 'hydra',
            code: 'H',
            items: [
                { path: 'hydra/clients', label: 'clients', icon: 'apps' },
                { path: 'hydra/consents', label: 'consents', icon: 'verified_user' },
                { path: 'hydra/keys', label: 'keys', icon: 'key' },
                { path: 'hydra/trusted-issuers', label: 'trusted_issuers', icon: 'link' },
                { path: 'hydra/tokens', label: 'tokens', icon: 'confirmation_number' },
            ],
        },
        {
            group: 'keto',
            code: 'P',
            items: [
                { path: 'keto/relation-tuples', label: 'relation_tuples', icon: 'account_tree' },
                { path: 'keto/check', label: 'check', icon: 'check_circle' },
                { path: 'keto/expand', label: 'expand', icon: 'lan' },
                { path: 'keto/namespaces', label: 'namespaces', icon: 'layers' },
            ],
        },
    ];

    protected readonly name = computed(() => {
        const me = this.meService.me();

        return me && identityName(me);
    });

    /** Closes the drawer after choosing a screen, when it covers the content */
    protected navigated() {
        if (this.narrow()) {
            this.opened.set(false);
        }
    }
}
