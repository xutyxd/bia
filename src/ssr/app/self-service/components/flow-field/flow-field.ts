import { Component, computed, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Checkbox } from '@xutyxd/shell-84/checkbox';
import { S84CopyButton } from '@xutyxd/shell-84/clipboard';
import { S84_FORM_FIELD_DIRECTIVES } from '@xutyxd/shell-84/form-field';
import { S84Input, S84PasswordToggle } from '@xutyxd/shell-84/input';

import { FlowMessage, FlowNode } from '@package';

import { KratosTextPipe } from '@common/pipes/kratos-text.pipe';

import { IFieldAside } from '../../interfaces/field-aside.interface';

/** Inputs of one-time codes: monospaced and spaced, like a tape counter */
const CODE_NAMES = ['code', 'totp_code', 'lookup_secret'];

/** Text nodes with codes or secrets, which are shown as such */
const SECRET_KEY = 'totp_secret_key';
const LOOKUP_CODES = 'lookup_secret_codes';

/** A node of a Kratos form, except its buttons */
@Component({
    selector: 'app-flow-field',
    imports: [
        ...S84_FORM_FIELD_DIRECTIVES,
        KratosTextPipe,
        S84Checkbox,
        S84CopyButton,
        S84Input,
        S84PasswordToggle,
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
