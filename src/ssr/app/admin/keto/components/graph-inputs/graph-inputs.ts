import { Component, input, output } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlIcon } from '@litline/design/icon';

import { IGraphConnection } from '../../interfaces/relation-graph.interface';

/** Relations of a node where the cable over it can be plugged */
@Component({
    selector: 'app-graph-inputs',
    imports: [LlIcon, TranslocoPipe],
    templateUrl: './graph-inputs.html',
    styleUrl: './graph-inputs.scss',
})
export class GraphInputs {
    public readonly connections = input.required<IGraphConnection[]>();

    public readonly connected = output<IGraphConnection>();
}
