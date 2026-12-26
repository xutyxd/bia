import { Component, computed, DOCUMENT, effect, ElementRef, inject, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

import { TranslocoPipe } from '@jsverse/transloco';

import { LL_TABS } from '@litline/design/tabs';

import { LanguageSwitch } from '@common/components/language-switch/language-switch';
import { LivingLogo } from '@common/components/living-logo/living-logo';
import { ThemeToggle } from '@common/components/theme-toggle/theme-toggle';
import { APP_VERSION } from '@common/providers/app-version.provider';
import { clock, countdown, timeLeft } from '@common/services/countdown';
import { GateService } from '@common/services/gate.service';

/** Flows anyone can start, as tabs of the top bar */
const FLOWS = ['login', 'registration', 'recovery'];

/** Part of the time from which it is worth hurrying */
const SHORT = 0.2;

/** Screens without a session: the logo, alive, and next to it what it asks */
@Component({
    selector: 'app-self-service-layout',
    imports: [...LL_TABS, LanguageSwitch, LivingLogo, RouterOutlet, ThemeToggle, TranslocoPipe],
    templateUrl: './self-service-layout.html',
    styleUrl: './self-service-layout.scss',
    host: { '(window:pageshow)': 'back($event)' },
})
export class SelfServiceLayout {
    private readonly router = inject(Router);
    private readonly window = inject(DOCUMENT).defaultView;

    private readonly mark = viewChild.required<ElementRef<HTMLElement>>('mark');

    protected readonly gate = inject(GateService);
    protected readonly version = inject(APP_VERSION);

    protected readonly flows = FLOWS;
    protected readonly current = toSignal(
        this.router.events.pipe(
            filter((event) => event instanceof NavigationEnd),
            map(() => this.screenOf(this.router.url)),
        ),
        { initialValue: this.screenOf(this.router.url) },
    );

    private readonly now = clock();
    private readonly from = () => this.gate.flow()?.issuedAt;
    private readonly until = () => this.gate.flow()?.expiresAt;

    protected readonly left = countdown(this.until, this.now);
    protected readonly time = timeLeft(this.from, this.until, this.now);
    protected readonly short = computed(() => (this.time() ?? 1) < SHORT);

    constructor() {
        effect(() => {
            if (this.gate.beats()) {
                untracked(() => this.beat());
            }
        });
    }

    /** The light of the logo beats with every key */
    private beat() {
        const core = this.mark().nativeElement.querySelector('.ll-logo__core');

        if (core?.animate && !this.window?.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            core.animate({ scale: [1, 1.22, 1] }, { duration: 260, easing: 'ease-out' });
        }
    }

    /** The browser can bring the page back as it was when the form was sent */
    protected back({ persisted }: PageTransitionEvent) {
        if (persisted) {
            this.gate.busy.set(false);
        }
    }

    private screenOf(url: string) {
        return url.split(/[/?#]/)[1] ?? '';
    }
}
