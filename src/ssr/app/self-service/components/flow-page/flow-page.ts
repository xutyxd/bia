import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { S84Button } from '@xutyxd/shell-84/button';
import { S84Color } from '@xutyxd/shell-84/core';
import { S84Meter } from '@xutyxd/shell-84/meter';

import { Flow } from '@package';

import { Deck } from '@common/components/deck/deck';
import { countdown } from '@common/services/countdown';

import { flowForm, registrationStep } from '../../functions/flow-forms.function';
import { IFieldAside } from '../../interfaces/field-aside.interface';
import { SelfServiceTokens } from '../../self-service.tokens';

import { FlowExpired } from '../flow-expired/flow-expired';
import { FlowForm } from '../flow-form/flow-form';
import { FlowMessages } from '../flow-messages/flow-messages';

/** Silkscreen label and led of the deck of each flow */
const DECKS: Record<string, { code: string; led: S84Color }> = {
    login: { code: 'AUTH-DECK', led: 'primary' },
    registration: { code: 'REG-DECK', led: 'primary' },
    recovery: { code: 'REC-DECK', led: 'tertiary' },
    verification: { code: 'VER-DECK', led: 'tertiary' },
};

/** Screen to jump to from each flow. They are links to the server, which starts the new flow in Kratos */
const LINKS: Record<string, string> = {
    login: 'registration',
    registration: 'login',
    recovery: 'login',
    verification: 'login',
};

/** Steps of the flows that send a code: ask for the address, then for the code */
const CODE_STATES = ['choose_method', 'sent_email'];
const CODE_FLOWS = ['recovery', 'verification'];

/** Any Kratos flow but settings (see AccountPage): what it shows depends only on the nodes Kratos sends */
@Component({
    selector: 'app-flow-page',
    imports: [Deck, FlowExpired, FlowForm, FlowMessages, S84Button, S84Meter, TranslocoPipe],
    templateUrl: './flow-page.html',
})
export class FlowPage {
    private readonly route = inject(ActivatedRoute);
    private readonly transloco = inject(TranslocoService);

    public readonly type = signal<string>(this.route.snapshot.data[SelfServiceTokens.TYPE]);

    public readonly flow = signal<Flow | null>(this.route.snapshot.data[SelfServiceTokens.FLOW]);

    protected readonly form = computed(() => {
        const flow = this.flow();

        return flow && flowForm(flow);
    });

    protected readonly deck = computed(() => DECKS[this.type()]);

    /** `AUTH-DECK // FLOW 8F2A`: the start of the id, to tell flows apart when reporting a problem */
    protected readonly code = computed(
        () => `${this.deck().code} // FLOW ${this.flow()?.id.slice(0, 4).toUpperCase() ?? ''}`,
    );

    protected readonly timeLeft = countdown(() => this.flow()?.expiresAt);

    /** Variant of the texts: second factor, confirm the session again, code sent... */
    private readonly variant = computed(() => {
        const flow = this.flow();

        if (this.type() === 'login') {
            return flow?.requestedAal === 'aal2' ? 'aal2' : flow?.refresh ? 'refresh' : 'default';
        }

        return flow?.state === 'sent_email' ? 'sent' : 'default';
    });

    protected readonly heading = computed(() => `flow.${this.type()}.${this.variant()}.title`);
    protected readonly text = computed(() => `flow.${this.type()}.${this.variant()}.text`);

    /** Step of the flow and how many it has, when it has steps */
    protected readonly step = computed(() => {
        const flow = this.flow();

        if (!flow) {
            return undefined;
        }

        if (this.type() === 'registration') {
            const step = registrationStep(flow);

            return step && { value: step, total: 2 };
        }

        // Login has states too, but it is one step
        const index = CODE_FLOWS.includes(this.type()) ? CODE_STATES.indexOf(flow.state ?? '') : -1;

        return index === -1 ? undefined : { value: index + 1, total: CODE_STATES.length };
    });

    protected readonly link = computed(() => {
        const link = LINKS[this.type()];
        const returnTo = this.flow()?.returnTo;
        const search = returnTo ? `?${new URLSearchParams({ return_to: returnTo })}` : '';

        return { link, href: `/${link}${search}` };
    });

    /** Login: forgot the password? next to its label */
    protected readonly asides = computed(() => {
        const asides: Record<string, IFieldAside> = {};

        if (this.type() === 'login' && this.variant() === 'default') {
            asides['password'] = { href: '/recovery', label: this.transloco.translate('flow.links.recovery') };
        }

        return asides;
    });
}
