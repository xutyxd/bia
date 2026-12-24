import { Component, computed, input, output } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Icon } from '@xutyxd/shell-84/icon';

import { IGraphConnection, IGraphNode } from '../../interfaces/relation-graph.interface';
import { PermissionLight } from '../../services/relation-graph.service';

import { GraphInputs } from '../graph-inputs/graph-inputs';

/** Names a folded node shows of its members */
const PREVIEW = 3;

/** A module of the patch bay: an input per relation, a light per permission and an output to plug it in another */
@Component({
    selector: 'app-graph-node',
    imports: [GraphInputs, S84Icon, TranslocoPipe],
    templateUrl: './graph-node.html',
    styleUrl: './graph-node.scss',
    host: {
        '[attr.data-node]': 'node().key',
        '[attr.data-kind]': 'node().kind',
        '[class.graph-node--dim]': 'dim()',
        '[class.graph-node--selected]': 'selected()',
        '[class.graph-node--draft]': 'node().draft',
        '[class.graph-node--fold]': 'node().members.length',
        '[class.graph-node--open]': '!!connections()',
    },
})
export class GraphNode {
    public readonly node = input.required<IGraphNode>();
    public readonly names = input.required<ReadonlyMap<string, string>>();
    public readonly selected = input(false);
    public readonly dim = input(false);
    /** Permission chosen of this node */
    public readonly permission = input<string>();
    public readonly lights = input<ReadonlyMap<string, PermissionLight>>(new Map());
    /** Relations with a cable of the model that it does not expect */
    public readonly odd = input<ReadonlySet<string>>(new Set());
    public readonly editable = input(false);
    /** A cable is over this node: where it can be plugged */
    public readonly connections = input<IGraphConnection[]>();

    public readonly chosen = output<void>();
    public readonly permissionChosen = output<string>();
    /** Its output was pressed: a cable starts here */
    public readonly started = output<void>();
    public readonly connected = output<IGraphConnection>();

    protected readonly name = computed(() => {
        const { key, name, members } = this.node();

        return members.length ? String(members.length) : (this.names().get(key) ?? name);
    });
    /** An id that is an identity has a name of its own */
    protected readonly identity = computed(
        () => this.node().namespace === undefined && this.name() !== this.node().name,
    );
    protected readonly preview = computed(() => {
        const { members } = this.node();
        const names = members.slice(0, PREVIEW).map(({ key, name }) => this.names().get(key) ?? name);

        return `${names.join(', ')}${members.length > PREVIEW ? '…' : ''}`;
    });

    protected light(permission: string): PermissionLight | undefined {
        return this.lights().get(`${this.node().key}#${permission}`);
    }
}
