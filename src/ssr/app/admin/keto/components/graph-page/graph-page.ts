import { afterNextRender, Component, computed, effect, inject, Injector, input, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlBadge } from '@litline/design/badge';
import { LlButton, LlIconButton } from '@litline/design/button';
import { LlDialog } from '@litline/design/dialog';
import { LlIcon } from '@litline/design/icon';
import { LlTag } from '@litline/design/tag';

import { Loading } from '@common/components/loading/loading';
import { SearchField } from '@common/components/search-field/search-field';

import { READABLE_ZOOM } from '../../consts/graph-size.const';
import { nodeKey } from '../../functions/build-graph.function';
import { IGraphRef } from '../../interfaces/relation-graph.interface';
import { RelationGraphService } from '../../services/relation-graph.service';

import { GraphCanvas } from '../graph-canvas/graph-canvas';
import { GraphNodeDialog, IGraphNodeDialogData } from '../graph-node-dialog/graph-node-dialog';
import { GraphPanel } from '../graph-panel/graph-panel';

/** Every relation at a glance, live and ready to change. The node it is around lives in the url, to share it */
@Component({
    selector: 'app-graph-page',
    imports: [
        Loading,
        LlTag,
        GraphCanvas,
        GraphPanel,
        RouterLink,
        LlBadge,
        LlButton,
        LlIcon,
        LlIconButton,
        SearchField,
        TranslocoPipe,
    ],
    providers: [RelationGraphService],
    templateUrl: './graph-page.html',
    styleUrl: './graph-page.scss',
    host: {
        '(document:keydown.escape)': 'escape($event)',
    },
})
export class GraphPage {
    private readonly dialog = inject(LlDialog);
    private readonly injector = inject(Injector);
    private readonly router = inject(Router);
    protected readonly graphService = inject(RelationGraphService);

    private readonly canvas = viewChild(GraphCanvas);

    /** Query params */
    public readonly namespace = input<string>();
    public readonly object = input<string>();
    public readonly subjectId = input<string>();

    /** Node the graph is around */
    protected readonly around = computed<IGraphRef | undefined>(() => {
        const [namespace, object, subjectId] = [this.namespace(), this.object(), this.subjectId()];

        return subjectId ? { name: subjectId } : namespace && object ? { namespace, name: object } : undefined;
    });
    protected readonly aroundName = computed(() => {
        const around = this.around();
        const key = around && nodeKey(around);

        return around?.namespace === undefined ? (this.graphService.names().get(key ?? '') ?? around?.name) : key;
    });

    /** Over the rest of the admin, using the whole window */
    protected readonly expanded = signal(false);
    protected readonly search = signal('');
    protected readonly found = computed(() => this.graphService.find(this.search()));

    constructor() {
        effect(() => {
            const around = this.around();

            this.graphService.focus.set(
                !around
                    ? {}
                    : around.namespace === undefined
                      ? { subjectId: around.name }
                      : { namespace: around.namespace, object: around.name },
            );

            if (around) {
                this.graphService.select({ node: nodeKey(around) });
            }
        });
    }

    protected expand(expanded: boolean) {
        this.expanded.set(expanded);
        afterNextRender(() => this.canvas()?.fit(READABLE_ZOOM), { injector: this.injector });
    }

    /** Unless it was for a dialog or for the cable in the hand */
    protected escape(event: Event) {
        if (this.expanded() && !event.defaultPrevented && !this.graphService.plugging()) {
            this.expand(false);
        }
    }

    /** Goes to the next node found each time */
    protected next(event: Event) {
        event.preventDefault();

        const found = this.found();
        const current = found.findIndex(({ key }) => key === this.graphService.selection().node);

        if (found.length) {
            this.graphService.reveal(found[(current + 1) % found.length].key);
        }
    }

    protected choose(action: IGraphNodeDialogData['action']) {
        this.dialog
            .open<IGraphRef, IGraphNodeDialogData>(GraphNodeDialog, { data: { action }, width: '520px' })
            .closed.subscribe((ref) => {
                if (ref && action === 'add') {
                    this.graphService.put(ref);
                } else if (ref) {
                    this.router.navigate([], {
                        queryParams:
                            ref.namespace === undefined
                                ? { subjectId: ref.name }
                                : { namespace: ref.namespace, object: ref.name },
                    });
                }
            });
    }
}
