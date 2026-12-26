import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlAlert } from '@litline/design/alert';
import { LlButton } from '@litline/design/button';

import { FlowError } from '@package';

import { Gate } from '@common/components/gate/gate';

import { SelfServiceTokens } from '../../self-service.tokens';

/** Error of Kratos (`ui_url` of the error flow), with its code and reason */
@Component({
    selector: 'app-flow-error-page',
    imports: [Gate, LlAlert, LlButton, TranslocoPipe],
    template: `
        <app-gate
            [code]="code()"
            tone="error"
            [heading]="'flow.error.title' | transloco"
            [text]="'flow.error.description' | transloco"
            [links]="false"
        >
            @if (flowError(); as error) {
                <ll-alert color="error" [heading]="error.message">{{ error.reason ?? error.message }}</ll-alert>
            }
            <a ll-button="filled" size="lg" block href="/login">{{ 'flow.error.action' | transloco }}</a>
        </app-gate>
    `,
})
export class FlowErrorPage {
    private readonly route = inject(ActivatedRoute);

    public readonly flowError = signal<FlowError | null>(this.route.snapshot.data[SelfServiceTokens.FLOW_ERROR]);

    protected readonly code = computed(() => String(this.flowError()?.code ?? 500));
}
