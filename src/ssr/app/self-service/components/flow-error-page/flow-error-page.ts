import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Alert } from '@xutyxd/shell-84/alert';
import { S84Button } from '@xutyxd/shell-84/button';

import { FlowError } from '@package';

import { Deck } from '@common/components/deck/deck';

import { SelfServiceTokens } from '../../self-service.tokens';

/** Error of Kratos (`ui_url` of the error flow), with its code and reason */
@Component({
    selector: 'app-flow-error-page',
    imports: [Deck, S84Alert, S84Button, TranslocoPipe],
    template: `
        <app-deck
            [code]="code()"
            led="error"
            [heading]="'flow.error.title' | transloco"
            [text]="'flow.error.description' | transloco"
            [actions]="false"
        >
            @if (flowError(); as error) {
                <s84-alert color="error" [heading]="error.message">{{ error.reason ?? error.message }}</s84-alert>
            }
            <a s84-button="filled" size="lg" block href="/login">{{ 'flow.error.action' | transloco }}</a>
        </app-deck>
    `,
})
export class FlowErrorPage {
    private readonly route = inject(ActivatedRoute);

    public readonly flowError = signal<FlowError | null>(this.route.snapshot.data[SelfServiceTokens.FLOW_ERROR]);

    protected readonly code = computed(() => `ERR-${this.flowError()?.code ?? 500} // FAULT`);
}
