import { Component, computed, input, linkedSignal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlCheckbox } from '@litline/design/checkbox';
import { LlCopyButton } from '@litline/design/clipboard';
import { LL_FORM_FIELD_DIRECTIVES } from '@litline/design/form-field';
import { LlInput, LlPasswordToggle } from '@litline/design/input';

import { FlowMessage, FlowNode } from '@package';

import { KratosTextPipe } from '@common/pipes/kratos-text.pipe';

import { IFieldAside } from '../../interfaces/field-aside.interface';

/** Inputs of one-time codes */
const CODE_NAMES = ['code', 'totp_code', 'lookup_secret'];

/** Digits of the codes that come by email or from the app: each one has its line. Backup codes are longer texts */
const DIGITS = 6;

/** Text nodes with codes or secrets, which are shown as such */
const SECRET_KEY = 'totp_secret_key';
const LOOKUP_CODES = 'lookup_secret_codes';

/** A node of a Kratos form, except its buttons */
@Component({
    selector: 'app-flow-field',
    imports: [
        ...LL_FORM_FIELD_DIRECTIVES,
        KratosTextPipe,
        LlCheckbox,
        LlCopyButton,
        LlInput,
        LlPasswordToggle,
        TranslocoPipe,
    ],
    templateUrl: './flow-field.html',
    styleUrl: './flow-field.scss',
    host: {
        '[class.hidden]': 'kind() === "hidden" || kind() === "none"',
    },
})
export class FlowField {
    public readonly node = input.required<FlowNode>();
    /** Link next to the label (forgot the password?) */
    public readonly aside = input<IFieldAside>();

    /** How to render it. Scripts are loaded by the form; divs belong to methods without screen (captcha) */
    protected readonly kind = computed(() => {
        const { type, inputType, id, name } = this.node();

        switch (type) {
            case 'input':
                if (inputType === 'hidden' || inputType === 'checkbox') {
                    return inputType;
                }

                return CODE_NAMES.includes(name ?? '') ? 'code' : 'input';
            case 'text':
                return id === SECRET_KEY ? 'secret' : id === LOOKUP_CODES ? 'codes' : 'text';
            case 'img':
            case 'a':
                return type;
            default:
                return 'none';
        }
    });

    protected readonly cells = computed(() => (this.node().name === 'lookup_secret' ? null : DIGITS));

    /** Digits written: their lines light up */
    protected readonly written = linkedSignal(() => String(this.node().value ?? '').length);

    /** Secret of the authenticator app, in the context of its text */
    protected readonly secret = computed(() => String(this.node().text?.context?.['secret'] ?? ''));

    /** Backup codes, each one with its own text (the used ones say when) */
    protected readonly codes = computed(() => {
        const secrets = (this.node().text?.context?.['secrets'] ?? []) as FlowMessage[];

        return secrets.map((secret) => ({ ...secret, used: secret.id === 1050014 }));
    });

    protected readonly allCodes = computed(() =>
        this.codes()
            .filter(({ used }) => !used)
            .map(({ text }) => text)
            .join('\n'),
    );
}
