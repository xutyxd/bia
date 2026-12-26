import { Component, input } from '@angular/core';

import { LlAlert } from '@litline/design/alert';
import { LlColor } from '@litline/design/core';

import { FlowMessage } from '@package';

import { KratosTextPipe } from '@common/pipes/kratos-text.pipe';

const COLORS: Record<FlowMessage['type'], LlColor> = {
    error: 'error',
    success: 'success',
    info: 'info',
};

/** What Kratos says about the whole flow: wrong credentials, changes saved... with its code, to look for it */
@Component({
    selector: 'app-flow-messages',
    imports: [KratosTextPipe, LlAlert],
    template: `
        @for (message of messages(); track message.id) {
            <ll-alert [color]="colors[message.type]">
                {{ message | kratosText }}
                <span class="flow-messages__code">{{ message.id }}</span>
            </ll-alert>
        }
    `,
    styleUrl: './flow-messages.scss',
})
export class FlowMessages {
    public readonly messages = input.required<FlowMessage[]>();

    protected readonly colors = COLORS;
}
