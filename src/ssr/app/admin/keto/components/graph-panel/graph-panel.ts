import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Badge } from '@xutyxd/shell-84/badge';
import { S84Button, S84IconButton } from '@xutyxd/shell-84/button';
import { S84Option } from '@xutyxd/shell-84/core';
import { S84Dialog } from '@xutyxd/shell-84/dialog';
import { S84FormField, S84Label } from '@xutyxd/shell-84/form-field';
import { S84Icon } from '@xutyxd/shell-84/icon';
import { S84Select } from '@xutyxd/shell-84/select';

import { RelationTuple } from '@package';

import { IdentityRef } from '@admin/components/identity-ref/identity-ref';

import { nodeKey, objectRef, subjectRef } from '../../functions/build-graph.function';
import { graphConnections } from '../../functions/graph-connections.function';
import { traceNode } from '../../functions/trace-graph.function';
import { tupleText } from '../../functions/tuple-text.function';
import { ITupleDraft } from '../../interfaces/tuple-draft.interface';
import { GraphKind, IGraphEdge, IGraphNode } from '../../interfaces/relation-graph.interface';
import { RelationGraphService } from '../../services/relation-graph.service';

import { TupleDialog } from '../tuple-dialog/tuple-dialog';

/** What the selection means, in words, and what can be done with it. Without selection, how to read the graph */
@Component({
    selector: 'app-graph-panel',
    imports: [
        DatePipe,
        FormsModule,
        IdentityRef,
        RouterLink,
        S84Badge,
        S84Button,
        S84FormField,
        S84Icon,
        S84IconButton,
        S84Label,
        S84Option,
        S84Select,
        TranslocoPipe,
    ],
    templateUrl: './graph-panel.html',
    styleUrl: './graph-panel.scss',
})
export class GraphPanel {
    private readonly dialog = inject(S84Dialog);
    protected readonly graphService = inject(RelationGraphService);

    protected readonly tupleText = tupleText;
    protected readonly kinds: GraphKind[] = ['who', 'via', 'what'];

    protected readonly node = this.graphService.selectedNode;
    protected readonly edge = this.graphService.selectedEdge;

    /** The graph is already only about the node */
    protected readonly isolated = computed(() => {
        const { namespace, object, subjectId } = this.graphService.focus();
        const name = subjectId ?? object;

        return name !== undefined && nodeKey({ namespace, name }) === this.node()?.key;
    });

    protected readonly inputs = computed(() => this.edgesOf('target'));
    protected readonly outputs = computed(() => this.edgesOf('source'));

    /** What someone can do, by object. Reached without any permission is worth knowing too */
    protected readonly abilities = computed(() => {
        const node = this.node();
        const lights = this.graphService.lights();

        return node?.kind === 'who'
            ? this.reached(node, 'down', 'what').map((what) => ({
                  what,
                  permissions: what.permissions.filter((name) => lights.get(`${what.key}#${name}`) === 'allowed'),
              }))
            : [];
    });
    /** Who gets to the node, and with a permission chosen, only who has it */
    protected readonly people = computed(() => {
        const node = this.node();
        const lights = this.graphService.lights();

        return node && node.kind !== 'who'
            ? this.reached(node, 'up', 'who').filter(
                  ({ key }) => !this.graphService.selection().permission || lights.get(key) === 'allowed',
              )
            : [];
    });
    /** What a group or role leads to */
    protected readonly targets = computed(() => {
        const node = this.node();

        return node?.kind === 'via' ? this.reached(node, 'down', 'what') : [];
    });

    /** Other relations the cable could be in, and the one it is in */
    protected readonly relations = computed(() => {
        const edge = this.edge();
        const nodes = this.graphService.nodes();
        const free = edge
            ? graphConnections(
                  this.graphService.graph(),
                  this.graphService.model(),
                  nodes.get(edge.source)!,
                  nodes.get(edge.target)!,
              )
            : [];

        return edge && free.length ? [edge.relation, ...free.map(({ relation }) => relation)] : [];
    });

    private edgesOf(end: 'source' | 'target') {
        const key = this.node()?.key;

        return this.graphService.graph().edges.filter((edge) => edge[end] === key);
    }

    private reached({ key }: IGraphNode, direction: 'down' | 'up', kind: GraphKind) {
        const graph = this.graphService.graph();
        const { nodes } = traceNode(graph, key, direction);

        return graph.nodes.filter((node) => node.kind === kind && node.key !== key && nodes.has(node.key));
    }

    /** `Group:devs`, or the name of the identity */
    protected title(key: string): string {
        const node = this.graphService.nodes().get(key);

        return node ? this.graphService.title(node) : key;
    }

    /** Both ends of a change. They may not be in the graph any more */
    protected ends(tuple: RelationTuple) {
        return { subject: this.graphService.title(subjectRef(tuple)), object: this.graphService.title(objectRef(tuple)) };
    }

    protected focusOf({ namespace, name }: IGraphNode) {
        return namespace === undefined ? { subjectId: name } : { namespace, object: name };
    }

    /** The same as dragging a cable, with a form: for the keyboard, small screens and objects that are not drawn */
    protected plug({ namespace, name }: IGraphNode, end: 'source' | 'target') {
        const data: Partial<ITupleDraft> =
            end === 'target'
                ? { namespace, object: name }
                : namespace === undefined
                  ? { subjectId: name }
                  : { subjectMode: 'set', subjectSetNamespace: namespace, subjectSetObject: name };

        this.dialog
            .open<RelationTuple>(TupleDialog, { data, width: '720px' })
            .closed.subscribe((tuple) => tuple && this.graphService.refresh());
    }

    /** Moves the cable to another relation of the same object, without a moment without it */
    protected async move(edge: IGraphEdge, relation: string) {
        const nodes = this.graphService.nodes();
        const connection = graphConnections(
            this.graphService.graph(),
            this.graphService.model(),
            nodes.get(edge.source)!,
            nodes.get(edge.target)!,
        ).find((option) => option.relation === relation);

        if (connection) {
            await this.graphService.apply([
                { action: 'insert', tuple: connection.tuple },
                { action: 'delete', tuple: edge.tuples[0] },
            ]);
        }
    }
}
