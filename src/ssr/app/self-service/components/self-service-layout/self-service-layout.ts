import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

import { TranslocoPipe } from '@jsverse/transloco';

import { AppFooter } from '@common/components/app-footer/app-footer';
import { AppHeader } from '@common/components/app-header/app-header';

/** Silkscreen code of each screen in the top bar */
const SYSTEMS: Record<string, string> = {
    login: 'SYS.01 // AUTH',
    registration: 'SYS.02 // ENROLL',
    recovery: 'SYS.03 // RECOVER',
    verification: 'SYS.03 // VERIFY',
    forbidden: 'SYS.00 // DENIED',
    error: 'SYS.00 // FAULT',
    oauth2: 'SYS.06 // OAUTH2',
};

/** Flows anyone can start, as tabs of the top bar */
const FLOWS = ['login', 'registration', 'recovery'];

/** Chassis of the screens without a session: top bar with the flows, the deck and the footer */
@Component({
    selector: 'app-self-service-layout',
    imports: [AppFooter, AppHeader, RouterOutlet, TranslocoPipe],
    templateUrl: './self-service-layout.html',
    styleUrl: './self-service-layout.scss',
})
export class SelfServiceLayout {
    private readonly router = inject(Router);

    private readonly screen = toSignal(
        this.router.events.pipe(
            filter((event) => event instanceof NavigationEnd),
            map(() => this.screenOf(this.router.url)),
        ),
        { initialValue: this.screenOf(this.router.url) },
    );

    protected readonly flows = FLOWS;
    protected readonly current = this.screen;
    protected readonly system = computed(() => SYSTEMS[this.screen()] ?? SYSTEMS['error']);

    private screenOf(url: string) {
        return url.split(/[/?#]/)[1] ?? '';
    }
}
