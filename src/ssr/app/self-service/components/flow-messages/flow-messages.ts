import { Component, input } from '@angular/core';

import { S84Alert } from '@xutyxd/shell-84/alert';
import { S84Color } from '@xutyxd/shell-84/core';

import { FlowMessage } from '@package';

import { KratosTextPipe } from '@common/pipes/kratos-text.pipe';

const COLORS: Record<FlowMessage['type'], S84Color> = {
    error: 'error',
    success: 'primary',
    info: 'secondary',
};

/** What Kratos says about the whole flow: wrong credentials, changes saved... with its code as heading */
@Component({
    selector: 'app-flow-messages',
    imports: [KratosTextPipe, S84Alert],
    template: `
        @for (message of messages(); track message.id) {
            <s84-alert [color]="colors[message.type]" [heading]="heading(message)">
                {{ message | kratosText }}
            </s84-alert>
        }
    `,
    styleUrl: './flow-messages.scss',
})
export class FlowMessages {
    public readonly messages = input.required<FlowMessage[]>();

    protected readonly colors = COLORS;

    /** Silkscreen code of the message: `ERR-4000006`, `MSG-1060001` */
    protected heading({ id, type }: FlowMessage) {
        return `${type === 'error' ? 'ERR' : 'MSG'}-${id}`;
    }
}
