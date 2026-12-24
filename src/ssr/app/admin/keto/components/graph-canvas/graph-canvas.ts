import { afterNextRender, Component, computed, effect, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { S84Button, S84IconButton } from '@xutyxd/shell-84/button';
import { S84Icon } from '@xutyxd/shell-84/icon';

import { ConfirmService } from '@common/services/confirm.service';

import { GRAPH_SIZE, READABLE_ZOOM } from '../../consts/graph-size.const';
import { graphConnections } from '../../functions/graph-connections.function';
import { tupleText } from '../../functions/tuple-text.function';
import { IGraphConnection, IGraphEdge, IGraphNode } from '../../interfaces/relation-graph.interface';
import { RelationGraphService } from '../../services/relation-graph.service';

import { GraphNode } from '../graph-node/graph-node';

interface IPoint {
    x: number;
    y: number;
}

const ZOOM = { min: 0.35, max: 1.5 };
/** Pixels to the border where a cable being dragged scrolls, and how many it scrolls each frame */
const EDGE = { size: 48, step: 8 };

/** The patch bay: nodes as modules, tuples as cables. A cable dragged from an output to an input writes the tuple */
@Component({
    selector: 'app-graph-canvas',
    imports: [GraphNode, S84Button, S84Icon, S84IconButton, TranslocoPipe],
    templateUrl: './graph-canvas.html',
    styleUrl: './graph-canvas.scss',
    host: {
        '[style.--graph-width.px]': 'size.width',
        '[style.--graph-header.px]': 'size.header',
        '[style.--graph-port.px]': 'size.port',
        '[style.--graph-light.px]': 'size.light',
        '[style.--graph-padding.px]': 'size.padding',
    },
})
export class GraphCanvas {
    private readonly confirmService = inject(ConfirmService);
    private readonly injector = inject(Injector);
    private readonly transloco = inject(TranslocoService);
    protected readonly graphService = inject(RelationGraphService);

    private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');

    protected readonly size = GRAPH_SIZE;
    protected readonly none: ReadonlySet<string> = new Set();
    protected readonly zoom = signal(1);
    protected readonly layout = this.graphService.layout;

    /** Node the cable in the hand comes from */
    protected readonly source = signal<IGraphNode | undefined>(undefined);
    /** End of that cable */
    private readonly pointer = signal<IPoint>({ x: 0, y: 0 });
    /** Node under it, open to choose where to plug it */
    protected readonly opened = signal<string | undefined>(undefined);
    /** Node that does not take it */
    protected readonly refused = signal<string | undefined>(undefined);
    /** With the button down. Otherwise the cable is in the hand until something is pressed */
    protected readonly dragging = signal(false);
    private following?: AbortController;
    private frame?: number;
    /** The browser clicks what is behind after dropping a cable */
    private dropped = false;

    /** Where the cable in the hand can be plugged, by node */
    protected readonly connections = computed<Map<string, IGraphConnection[]> | undefined>(() => {
        const source = this.source();
        const graph = this.graphService.graph();

        return (
            source &&
            new Map(
                graph.nodes
                    .map((node): [string, IGraphConnection[]] => [
                        node.key,
                        graphConnections(graph, this.graphService.model(), source, node),
                    ])
                    .filter(([, connections]) => connections.length),
            )
        );
    });

    /** What is lit goes last, over the rest */
    protected readonly cables = computed(() => {
        const [layout, nodes, trace] = [this.layout(), this.graphService.nodes(), this.graphService.trace()];
        const [selected, fresh] = [this.graphService.selection().edge, this.graphService.fresh()];

        return this.graphService
            .graph()
            .edges.map((edge) => ({
                edge,
                kind: nodes.get(edge.source)!.kind,
                path: layout.cables.get(edge.key)!.path,
                text: edge.tuples.map(tupleText).join('\n'),
                lit: trace?.edges.has(edge.key) === true,
                dim: this.source() ? true : trace?.edges.has(edge.key) === false,
                selected: edge.key === selected,
                fresh: fresh.has(edge.key),
            }))
            .sort((a, b) => Number(a.lit) - Number(b.lit) || Number(a.selected) - Number(b.selected));
    });
    /** Relations of each node with a cable that the model does not expect */
    protected readonly odd = computed(() => {
        const odd = new Map<string, Set<string>>();

        this.graphService
            .graph()
            .edges.filter(({ expected }) => !expected)
            .forEach(({ target, relation }) => odd.set(target, (odd.get(target) ?? new Set()).add(relation)));

        return odd;
    });
    protected readonly middle = computed(() => {
        const edge = this.graphService.selectedEdge();

        return edge && this.layout().cables.get(edge.key)?.middle;
    });
    /** Cable in the hand */
    protected readonly loose = computed(() => {
        const source = this.source();
        const box = source && this.layout().boxes.get(source.key);

        if (!box) {
            return undefined;
        }

        const start = { x: box.x + GRAPH_SIZE.width, y: box.y + GRAPH_SIZE.header / 2 };
        const { x, y } = this.pointer();
        const bend = Math.max(40, Math.abs(x - start.x) / 2);

        return `M ${start.x} ${start.y} C ${start.x + bend} ${start.y} ${x - bend} ${y} ${x} ${y}`;
    });

    constructor() {
        let fitted = false;

        // The first time it is seen whole, if that is still readable
        effect(() => {
            if (this.graphService.loaded() && !fitted) {
                fitted = true;
                afterNextRender(() => this.fit(READABLE_ZOOM), { injector: this.injector });
            }
        });
        effect(() => {
            const revealed = this.graphService.revealed();

            if (revealed) {
                afterNextRender(() => this.center(revealed.key), { injector: this.injector });
            }
        });
    }

    protected dimmed({ key }: IGraphNode) {
        const connections = this.connections();

        return connections
            ? !connections.has(key) && key !== this.source()?.key
            : this.graphService.trace()?.nodes.has(key) === false;
    }

    protected titleOf(key: string) {
        const node = this.graphService.nodes().get(key);

        return node ? this.graphService.title(node) : key;
    }

    // Moving around

    public fit(min: number = ZOOM.min) {
        const { clientWidth, clientHeight } = this.viewport().nativeElement;
        const { width, height } = this.layout();

        if (clientWidth) {
            this.zoom.set(Math.max(min, Math.min(1, clientWidth / width, clientHeight / height)));
        }
    }

    protected scale(factor: number, at?: IPoint) {
        const element = this.viewport().nativeElement;
        const before = this.zoom();
        const zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, before * factor));
        const { x, y } = at ?? { x: element.clientWidth / 2, y: element.clientHeight / 2 };
        const point = { x: (element.scrollLeft + x) / before, y: (element.scrollTop + y) / before };

        this.zoom.set(zoom);
        // What was under the pointer stays there
        afterNextRender(() => element.scrollTo(point.x * zoom - x, point.y * zoom - y), { injector: this.injector });
    }

    protected wheel(event: WheelEvent) {
        if (event.ctrlKey || event.metaKey) {
            const { left, top } = this.viewport().nativeElement.getBoundingClientRect();

            event.preventDefault();
            this.scale(event.deltaY < 0 ? 1.1 : 1 / 1.1, { x: event.clientX - left, y: event.clientY - top });
        }
    }

    private center(key: string) {
        const element = this.viewport().nativeElement;
        const box = this.layout().boxes.get(key);

        if (box) {
            element.scrollTo?.({
                left: (box.x + GRAPH_SIZE.width / 2) * this.zoom() - element.clientWidth / 2,
                top: (box.y + box.height / 2) * this.zoom() - element.clientHeight / 2,
                behavior: 'smooth',
            });
        }
    }

    /** Dragging an output takes a cable out. Dragging the background moves the graph (fingers already scroll it) */
    protected press(event: PointerEvent) {
        const element = event.target as Element;

        if (event.button !== 0) {
            return;
        }

        if (element.closest('[data-output]')) {
            this.start(this.graphService.nodes().get(this.keyOf(element) ?? ''), event);
        } else if (event.pointerType === 'mouse' && !element.closest('button, [data-node], [data-cable]')) {
            this.pan(event);
        }
    }

    private pan(start: PointerEvent) {
        const element = this.viewport().nativeElement;
        const { scrollLeft, scrollTop } = element;
        const listeners = new AbortController();

        document.addEventListener(
            'pointermove',
            ({ clientX, clientY }) => {
                element.scrollTo(scrollLeft + start.clientX - clientX, scrollTop + start.clientY - clientY);
                this.dropped ||= Math.hypot(start.clientX - clientX, start.clientY - clientY) > 4;
            },
            listeners,
        );
        document.addEventListener('pointerup', () => this.release(listeners), listeners);
    }

    /** Ends a gesture, ignoring the click that follows it */
    private release(listeners: AbortController) {
        listeners.abort();
        setTimeout(() => (this.dropped = false));
    }

    /** With a cable in the hand, any part of a node takes it. The background lets everything go */
    protected click({ target }: Event) {
        const element = target as Element;
        const key = this.keyOf(element);

        if (this.dropped || element.closest('[data-output], [data-free]')) {
            return;
        }

        if (key && this.source()) {
            this.plugIn(key, this.relationOf(element));
        } else if (!element.closest('button, [data-node], [data-cable]')) {
            this.cancel();
            this.graphService.select({});
        }
    }

    // Plugging

    /** By dragging, or by pressing an output and then a node */
    protected start(source?: IGraphNode, event?: PointerEvent) {
        if (!source || (!event && this.source() === source)) {
            return;
        }

        this.cancel();
        this.source.set(source);
        this.graphService.plugging.set(true);

        const box = this.layout().boxes.get(source.key)!;
        this.pointer.set({ x: box.x + GRAPH_SIZE.width + 48, y: box.y + GRAPH_SIZE.header / 2 });

        this.following = new AbortController();
        document.addEventListener('pointermove', (move) => this.follow(move), this.following);
        document.addEventListener('keydown', ({ key }) => key === 'Escape' && this.cancel(), this.following);

        if (event) {
            this.dragging.set(true);
            document.addEventListener('pointerup', (up) => this.drop(up), { signal: this.following.signal, once: true });
        }
    }

    private follow(move: PointerEvent) {
        const { clientX, clientY, buttons } = move;
        const element = this.viewport().nativeElement;
        const { left, top, right, bottom } = element.getBoundingClientRect();
        const zoom = this.zoom();
        const key = this.keyOf(document.elementFromPoint(clientX, clientY));

        this.pointer.set({
            x: (clientX - left + element.scrollLeft) / zoom,
            y: (clientY - top + element.scrollTop) / zoom,
        });
        this.opened.set(key && this.connections()?.has(key) ? key : undefined);
        this.refused.set(key && key !== this.source()?.key && !this.opened() ? key : undefined);

        if (buttons) {
            const push = (at: number, start: number, end: number) =>
                at < start + EDGE.size ? -EDGE.step : at > end - EDGE.size ? EDGE.step : 0;

            const { scrollLeft, scrollTop } = element;

            element.scrollBy(push(clientX, left, right), push(clientY, top, bottom));
            cancelAnimationFrame(this.frame!);

            // Still at the border: it goes on until there is no more
            if (element.scrollLeft !== scrollLeft || element.scrollTop !== scrollTop) {
                this.frame = requestAnimationFrame(() => this.dragging() && this.follow(move));
            }
        }
    }

    private drop({ clientX, clientY }: PointerEvent) {
        this.dragging.set(false);

        const element = document.elementFromPoint(clientX, clientY);
        const key = this.keyOf(element);

        // Released where it was pressed: it stays in the hand until something is chosen
        if (key === this.source()?.key) {
            return;
        }

        this.dropped = true;
        setTimeout(() => (this.dropped = false));

        // On a node that does not take it, it stays in the hand: the graph says why, and there may be another
        if (key) {
            this.plugIn(key, this.relationOf(element));
        } else {
            this.cancel();
        }
    }

    /** Plugs the cable in the relation, or in the only one there is. If there are more, the node asks which */
    private plugIn(key: string, relation?: string) {
        const connections = this.connections()?.get(key) ?? [];
        const connection =
            connections.find((option) => option.relation === relation) ??
            (connections.length === 1 ? connections[0] : undefined);

        if (connection) {
            this.connect(connection);
        } else {
            this.opened.set(connections.length ? key : undefined);
            this.refused.set(connections.length || key === this.source()?.key ? undefined : key);
        }
    }

    protected connect({ tuple }: IGraphConnection) {
        this.cancel();
        this.graphService.apply([{ action: 'insert', tuple }]);
    }

    /** With a cable in the hand, pressing a node is to plug it (`click`) */
    protected choose({ key }: IGraphNode, permission?: string) {
        if (!this.source()) {
            this.graphService.select({ node: key, permission });
        }
    }

    protected cancel() {
        this.following?.abort();
        this.source.set(undefined);
        this.dragging.set(false);
        this.opened.set(undefined);
        this.refused.set(undefined);
        this.graphService.plugging.set(false);
    }

    protected async unplug({ source, target, relation, tuples }: IGraphEdge) {
        const [tuple] = tuples;
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.keto.graph.unplug'),
            message: this.transloco.translate('admin.keto.graph.unplug_confirm', {
                subject: this.titleOf(source),
                object: this.titleOf(target),
                relation,
            }),
            confirm: this.transloco.translate('admin.keto.graph.unplug'),
        });

        if (confirmed) {
            await this.graphService.apply([{ action: 'delete', tuple }]);
        }
    }

    private relationOf(element: Element | null) {
        return element?.closest<HTMLElement>('[data-relation]')?.dataset['relation'];
    }

    private keyOf(element: Element | null) {
        return element?.closest<HTMLElement>('[data-node]')?.dataset['node'];
    }
}
