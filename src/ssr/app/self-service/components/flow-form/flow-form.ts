import { afterNextRender, Component, computed, inject, input, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LlIcon } from '@litline/design/icon';

import { FlowNode } from '@package';

import { KratosTextPipe } from '@common/pipes/kratos-text.pipe';
import { GateService } from '@common/services/gate.service';

import { isDestructive } from '../../functions/flow-forms.function';
import { IFieldAside } from '../../interfaces/field-aside.interface';
import { IFlowForm } from '../../interfaces/flow-form.interface';
import { KratosScriptService } from '../../services/kratos-script.service';

import { FlowField } from '../flow-field/flow-field';

/** Icon of the buttons of each method */
const ICONS: Record<string, string> = {
    passkey: 'passkey',
    webauthn: 'key',
    code: 'pin',
    totp: 'phonelink_lock',
    lookup_secret: 'password',
};

/**
 * Native form sent by the browser straight to Kratos: passwords never go through this app.
 * Buttons of passkeys and security keys run the script of Kratos instead (they need JavaScript).
 */
@Component({
    selector: 'app-flow-form',
    imports: [FlowField, KratosTextPipe, LlButton, LlIcon, TranslocoPipe],
    templateUrl: './flow-form.html',
    styleUrl: './flow-form.scss',
    host: { '(window:pageshow)': 'back($event)' },
})
export class FlowForm {
    private readonly script = inject(KratosScriptService);

    protected readonly gate = inject(GateService);

    public readonly form = input.required<IFlowForm>();
    public readonly action = input.required<string>();
    public readonly method = input.required<string>();
    /** Links next to the label of some fields, by name */
    public readonly asides = input<Record<string, IFieldAside>>({});
    /** Buttons as wide as the form */
    public readonly block = input(true);

    /** Button the form was sent with: its line runs until the browser gets the answer */
    protected readonly sending = signal<FlowNode | undefined>(undefined);

    /** A main button that is also the only button of its method is drawn full width */
    protected readonly hasMore = computed(() => {
        const { alternatives, providers } = this.form();

        return alternatives.length + providers.length > 0;
    });

    constructor() {
        afterNextRender(() => void this.script.load(this.form().fields));
    }

    protected readonly isDestructive = isDestructive;

    protected icon(node: FlowNode) {
        return ICONS[node.group];
    }

    /** The browser sends it: here it only shows. A page that comes back from its cache starts again */
    protected submitted({ submitter }: SubmitEvent) {
        const { primary, alternatives, providers, secondary } = this.form();
        const button = submitter as HTMLButtonElement | null;

        this.sending.set(
            [...primary, ...alternatives, ...providers, ...secondary].find(
                ({ name, value }) => name === button?.name && String(value ?? '') === button?.value,
            ),
        );
        this.gate.busy.set(true);
    }

    protected back({ persisted }: PageTransitionEvent) {
        if (persisted) {
            this.sending.set(undefined);
        }
    }

    protected trigger(node: FlowNode) {
        this.script.run(node.onclickTrigger as string);
    }
}
