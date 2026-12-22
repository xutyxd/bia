import { afterNextRender, Component, computed, inject, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Button } from '@xutyxd/shell-84/button';
import { S84Icon } from '@xutyxd/shell-84/icon';

import { FlowNode } from '@package';

import { KratosTextPipe } from '@common/pipes/kratos-text.pipe';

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
    imports: [FlowField, KratosTextPipe, S84Button, S84Icon, TranslocoPipe],
    templateUrl: './flow-form.html',
    styleUrl: './flow-form.scss',
})
export class FlowForm {
    private readonly script = inject(KratosScriptService);

    public readonly form = input.required<IFlowForm>();
    public readonly action = input.required<string>();
    public readonly method = input.required<string>();
    /** Links next to the label of some fields, by name */
    public readonly asides = input<Record<string, IFieldAside>>({});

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

    protected trigger(node: FlowNode) {
        this.script.run(node.onclickTrigger as string);
    }
}
