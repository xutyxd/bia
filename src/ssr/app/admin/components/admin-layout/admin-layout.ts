import { Component, computed, inject, linkedSignal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LlIcon } from '@litline/design/icon';
import { LL_LIST } from '@litline/design/list';
import { LL_SIDENAV, llBreakpointMatches } from '@litline/design/sidenav';

import { AppFooter } from '@common/components/app-footer/app-footer';
import { AppHeader } from '@common/components/app-header/app-header';
import { identityName } from '@common/functions/identity-name.function';

import { ADMIN_MENU } from '../../consts/admin-menu.const';
import { MeService } from '../../services/me.service';

@Component({
    selector: 'app-admin-layout',
    imports: [
        ...LL_LIST,
        ...LL_SIDENAV,
        AppFooter,
        AppHeader,
        RouterLink,
        RouterLinkActive,
        RouterOutlet,
        LlButton,
        LlIcon,
        TranslocoPipe,
    ],
    templateUrl: './admin-layout.html',
    styleUrl: './admin-layout.scss',
})
export class AdminLayout {
    private readonly meService = inject(MeService);

    /** On narrow screens the menu is a drawer over the content, closed until asked for */
    protected readonly narrow = llBreakpointMatches();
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
