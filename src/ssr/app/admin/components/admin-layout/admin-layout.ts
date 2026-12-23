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

import { ADMIN_MENU } from '../../consts/admin-menu.const';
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

    /** Only the screens the user can see */
    protected readonly menu = computed(() =>
        ADMIN_MENU.map((section) => ({
            ...section,
            items: section.items.filter(({ permission }) => this.meService.can(permission)),
        })).filter(({ items }) => items.length),
    );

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
