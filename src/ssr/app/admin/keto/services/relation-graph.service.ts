import {
    afterNextRender,
    computed,
    DestroyRef,
    effect,
    inject,
    Injectable,
    linkedSignal,
    resource,
    signal,
    untracked,
} from '@angular/core';

import { RelationGraph, RelationGraphQuery, RelationTuple, RelationTuplePatch } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { identityName } from '@common/functions/identity-name.function';
import { ErrorTextService } from '@common/services/error-text.service';

import { IdentityNamesService } from '../../services/identity-names.service';
import { MeService } from '../../services/me.service';

import { buildGraph, edgeKey, nodeKey, objectRef, subjectRef } from '../functions/build-graph.function';
import { foldGraph } from '../functions/fold-graph.function';
import { layoutGraph } from '../functions/layout-graph.function';
import { joinTraces, traceEdge, traceNode, tracePath } from '../functions/trace-graph.function';
import { IGraphChange } from '../interfaces/graph-change.interface';
import { IGraphNode, IGraphRef, IGraphSelection, IGraphTrace } from '../interfaces/relation-graph.interface';

import { KetoNamespacesService } from './keto-namespaces.service';

/** What Keto says of a permission: `unknown` when it could not answer or was not asked */
export type PermissionLight = 'allowed' | 'denied' | 'unknown';

interface IAnswer extends RelationGraph {
    focus: RelationGraphQuery;
    /** The same tuples give the same text, whatever their order */
    text: string;
}

interface IQuestion {
    key: string;
    tuple: RelationTuple;
}

const REFRESH = 5000;
/** How long a new cable stands out */
const FRESH = 4000;
const MAX_CHANGES = 8;
/** Most checks the API answers in one call */
const MAX_CHECKS = 200;

/** Everything the screen of the graph knows. Provided by the screen: it starts over each time it is opened */
@Injectable()
export class RelationGraphService {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly errorTextService = inject(ErrorTextService);
    private readonly identityNamesService = inject(IdentityNamesService);
    private readonly ketoNamespacesService = inject(KetoNamespacesService);
    private readonly meService = inject(MeService);

    /** Only administrators write tuples */
    public readonly editable = computed(() => this.meService.admin());
    public readonly model = this.ketoNamespacesService.namespaces;

    /** Node the graph is around. Empty: everything */
    public readonly focus = signal<RelationGraphQuery>(
        {},
        {
            equal: (a, b) => a.namespace === b.namespace && a.object === b.object && a.subjectId === b.subjectId,
        },
    );
    public readonly live = signal(true);
    /** Something is being plugged by hand: the graph does not move meanwhile */
    public readonly plugging = signal(false);

    private readonly request = resource({
        params: () => this.focus(),
        loader: async ({ params }): Promise<IAnswer> => {
            const graph = await this.authApi.admin.keto.graph(params);

            return { ...graph, focus: params, text: graph.tuples.map(edgeKey).sort().join('\n') };
        },
    });
    /**
     * A refresh that fails does not erase the graph, and one that brings the same does not draw it again.
     * One that was on its way when a cable was taken out waits for it: nothing moves under the hand
     */
    private readonly answer = linkedSignal<{ answer?: IAnswer; plugging: boolean }, IAnswer | undefined>({
        source: () => ({
            answer: this.request.hasValue() ? this.request.value() : undefined,
            plugging: this.plugging(),
        }),
        computation: ({ answer, plugging }, previous) => {
            const last = previous?.value;
            const same = last && answer?.focus === last.focus && answer.text === last.text;

            return !answer || same || (last && plugging) ? last : answer;
        },
    });

    /** Without the model everything would be drawn twice, each time in a place */
    public readonly loaded = computed(() => !!this.answer() && !this.ketoNamespacesService.resource.isLoading());
    public readonly failed = computed(() => !!this.request.error());
    public readonly truncated = computed(() => this.answer()?.truncated === true);
    public readonly count = computed(() => this.answer()?.tuples.length ?? 0);

    /** Areas of this administration: Keto does not know them until a tuple names them, so they are put by us */
    private readonly areasResource = resource({
        params: () => this.editable() || undefined,
        loader: () => this.authApi.admin.access.get(),
    });
    private readonly areas = computed<IGraphRef[]>(() =>
        this.areasResource.hasValue()
            ? (this.areasResource.value()?.areas ?? []).map(({ object }) => ({ namespace: 'Resource', name: object }))
            : [],
    );
    public readonly hasAreas = computed(() => this.areas().length > 0);
    public readonly areasShown = signal(true);

    /** Nodes put on the table by hand, to plug them. Each graph has its own */
    private readonly drafts = linkedSignal<unknown, IGraphRef[]>({ source: this.focus, computation: () => [] });
    /** Around a node there is only what reaches it and what it reaches */
    private readonly table = computed(() => {
        const { namespace, subjectId } = this.focus();

        return [...(this.areasShown() && !namespace && !subjectId ? this.areas() : []), ...this.drafts()];
    });
    private readonly unfolded = signal<ReadonlySet<string>>(new Set());

    private readonly wholeGraph = computed(() =>
        buildGraph(this.answer()?.tuples ?? [], this.model(), this.table()),
    );
    public readonly graph = computed(() => foldGraph(this.wholeGraph(), this.unfolded()));
    public readonly layout = computed(() => layoutGraph(this.graph()));
    public readonly nodes = computed(() => new Map(this.graph().nodes.map((node) => [node.key, node])));
    public readonly edges = computed(() => new Map(this.graph().edges.map((edge) => [edge.key, edge])));
    public readonly hasUnfolded = computed(() => this.unfolded().size > 0);

    /** Name of each node for a person: the email of an identity instead of its id */
    public readonly names = computed(
        () =>
            new Map(
                this.wholeGraph().nodes.map(({ key, namespace, name }) => {
                    const identity = namespace === undefined ? this.identityNamesService.get(name)() : undefined;

                    return [key, identity ? identityName(identity) : name];
                }),
            ),
    );

    /** `Group:devs`, or the name of an identity. Of a pile, how many there are */
    public title({ namespace, name, members }: IGraphRef & Partial<Pick<IGraphNode, 'members'>>): string {
        if (members?.length) {
            return `${namespace ?? ''} ×${members.length}`.trim();
        }

        const identity = namespace === undefined ? this.identityNamesService.get(name)() : undefined;

        return identity ? identityName(identity) : nodeKey({ namespace, name }).replace(/^@/, '');
    }

    /** What is worth a look: what the model does not expect and what goes in circles */
    public readonly warnings = computed(() => this.graph().edges.filter(({ expected, loop }) => !expected || loop));

    private readonly selected = signal<IGraphSelection>({});
    /** What is selected may have gone with a refresh */
    public readonly selection = computed<IGraphSelection>(() => {
        const { node, edge } = this.selected();

        return (node && this.nodes().has(node)) || (edge && this.edges().has(edge)) ? this.selected() : {};
    });
    public readonly selectedNode = computed(() => this.nodes().get(this.selection().node ?? ''));
    public readonly selectedEdge = computed(() => this.edges().get(this.selection().edge ?? ''));
    /** Node to bring into view */
    public readonly revealed = signal<{ key: string } | undefined>(undefined);

    /** Everything the selection touches, following the cables */
    private readonly reach = computed<IGraphTrace | undefined>(() => {
        const [graph, node, edge] = [this.graph(), this.selectedNode(), this.selectedEdge()];

        if (node) {
            const up = traceNode(graph, node.key, 'up');

            return this.selection().permission ? up : joinTraces(up, traceNode(graph, node.key, 'down'));
        }

        return edge && traceEdge(graph, edge);
    });

    /** What to ask Keto: the cables say what is joined, but only Keto knows what that allows */
    private readonly questions = computed<IQuestion[]>(() => {
        const [node, reach] = [this.selectedNode(), this.reach()];
        const permission = this.selection().permission;

        if (!node || !reach) {
            return [];
        }

        const reached = this.graph().nodes.filter(({ key }) => key !== node.key && reach.nodes.has(key));

        if (permission) {
            return reached
                .filter(({ kind }) => kind === 'who')
                .map((who) => ({ key: who.key, tuple: this.question(who, node, permission) }));
        }

        // A group is not someone: Keto answers for who is in it
        return node.kind === 'who'
            ? reached.flatMap((what) =>
                  what.permissions.map((name) => ({
                      key: `${what.key}#${name}`,
                      tuple: this.question(node, what, name),
                  })),
              )
            : [];
    });
    private readonly checks = resource({
        params: () => (this.questions().length ? this.questions() : undefined),
        loader: async ({ params }) => {
            const asked = params.slice(0, MAX_CHECKS);
            const answers = await this.authApi.admin.keto.checkBatch(asked.map(({ tuple }) => tuple));

            return new Map<string, PermissionLight>(
                asked.map(({ key }, index) => {
                    const { allowed, error } = answers[index];

                    return [key, error ? 'unknown' : allowed ? 'allowed' : 'denied'];
                }),
            );
        },
    });

    public readonly checking = computed(() => this.checks.isLoading());
    /** By `node#permission` when someone is selected, by node when a permission is. Missing: not answered */
    public readonly lights = computed<ReadonlyMap<string, PermissionLight>>(() =>
        this.checks.hasValue() ? this.checks.value() : new Map(),
    );
    /** There were more questions than the ones Keto was asked */
    public readonly unasked = computed(() => Math.max(0, this.questions().length - MAX_CHECKS));

    /** What lights up. undefined: nothing is selected and everything looks the same */
    public readonly trace = computed<IGraphTrace | undefined>(() => {
        const [node, reach] = [this.selectedNode(), this.reach()];

        // Of who gets to the object, only the ones that have the permission
        if (node && this.selection().permission && this.checks.hasValue()) {
            const allowed = [...this.lights()].filter(([, light]) => light === 'allowed').map(([key]) => key);
            const itself = { nodes: new Set([node.key]), edges: new Set<string>() };

            return joinTraces(itself, ...allowed.map((key) => tracePath(this.graph(), key, node.key)));
        }

        return reach;
    });

    public readonly changes = signal<IGraphChange[]>([]);
    /** Cables that have just appeared */
    public readonly fresh = signal<ReadonlySet<string>>(new Set());

    public readonly busy = signal(false);
    public readonly error = signal<string | undefined>(undefined);

    constructor() {
        const destroyRef = inject(DestroyRef);
        let last: IAnswer | undefined;

        effect(() => {
            const answer = this.answer();

            untracked(() => last && answer && this.compare(last, answer));
            last = answer;
        });

        // Keto does not tell when something changes: it is asked while someone is looking
        afterNextRender(() => {
            const refresh = () => {
                if (this.live() && !this.busy() && !this.plugging() && document.visibilityState === 'visible') {
                    this.request.reload();
                }
            };
            const timer = setInterval(refresh, REFRESH);

            document.addEventListener('visibilitychange', refresh);
            destroyRef.onDestroy(() => {
                clearInterval(timer);
                document.removeEventListener('visibilitychange', refresh);
            });
        });
    }

    private question(who: IGraphNode, what: IGraphNode, permission: string): RelationTuple {
        // The members of a folded node have the same cables, so they get the same answer
        const [subject, object] = [who.members[0] ?? who, what.members[0] ?? what];
        const tuple = { namespace: object.namespace!, object: object.name, relation: permission };

        return subject.namespace === undefined
            ? { ...tuple, subjectId: subject.name }
            : { ...tuple, subjectSet: { namespace: subject.namespace, object: subject.name, relation: '' } };
    }

    /** Writes down what changed between two answers, unless they are not about the same */
    private compare(before: IAnswer, after: IAnswer) {
        if (before.focus !== after.focus || before.truncated || after.truncated) {
            this.changes.set([]);

            return;
        }

        const time = new Date();
        const missing = (from: IAnswer, to: IAnswer) => {
            const known = new Set(to.tuples.map(edgeKey));

            return from.tuples.filter((tuple) => !known.has(edgeKey(tuple)));
        };
        const added = missing(after, before);
        const found = [
            ...added.map((tuple) => ({ action: 'insert' as const, tuple })),
            ...missing(before, after).map((tuple) => ({ action: 'delete' as const, tuple })),
        ];

        this.changes.update((changes) => {
            const next = (changes[0]?.id ?? 0) + found.length;

            return [...found.map((change, index) => ({ ...change, time, id: next - index })), ...changes].slice(
                0,
                MAX_CHANGES,
            );
        });

        const fresh = new Set(added.map(edgeKey));
        this.fresh.set(fresh);
        setTimeout(() => this.fresh.update((current) => (current === fresh ? new Set() : current)), FRESH);
    }

    public refresh() {
        this.request.reload();
    }

    public select(selection: IGraphSelection) {
        this.selected.set(selection);
    }

    /** Selects a node wherever it is, also inside a folded one */
    public reveal(key: string) {
        const fold = this.graph().nodes.find(({ members }) => members.some((member) => member.key === key));

        if (fold) {
            this.unfold(fold.key);
        }

        this.select({ node: key });
        this.revealed.set({ key });
    }

    public unfold(key: string) {
        this.unfolded.update((unfolded) => new Set([...unfolded, key]));
    }

    public fold() {
        this.unfolded.set(new Set());
    }

    /** Nodes whose name, id or namespace has the text */
    public find(text: string): IGraphNode[] {
        const search = text.trim().toLowerCase();

        return search
            ? this.wholeGraph().nodes.filter(({ key }) =>
                  `${key} ${this.names().get(key)}`.toLowerCase().includes(search),
              )
            : [];
    }

    /** Puts a node on the table, to plug it. It is not in Keto until then */
    public put(ref: IGraphRef) {
        this.keep([ref]);
        this.reveal(nodeKey(ref));
    }

    /** Whether it was put by hand: the areas are hidden all at once */
    public discardable({ key }: IGraphNode) {
        return this.drafts().some((ref) => nodeKey(ref) === key);
    }

    public discard({ key }: IGraphNode) {
        this.drafts.update((drafts) => drafts.filter((ref) => nodeKey(ref) !== key));
    }

    private keep(refs: IGraphRef[]) {
        this.drafts.update((drafts) => [
            ...new Map([...drafts, ...refs].map((ref) => [nodeKey(ref), ref])).values(),
        ]);
    }

    /** Writes in Keto, now. Every change, or none */
    public async apply(changes: RelationTuplePatch): Promise<boolean> {
        this.busy.set(true);
        this.error.set(undefined);

        try {
            await this.authApi.admin.keto.relationTuples.patch(changes);
            // An object without tuples does not exist: it stays on the table to be plugged again
            this.keep(
                changes
                    .filter(({ action }) => action === 'delete')
                    .flatMap(({ tuple }) => [objectRef(tuple), subjectRef(tuple)]),
            );
            this.request.reload();

            return true;
        } catch (error) {
            this.error.set(this.errorTextService.get(error));

            return false;
        } finally {
            this.busy.set(false);
        }
    }

    public undo({ action, tuple }: IGraphChange) {
        return this.apply([{ action: action === 'insert' ? 'delete' : 'insert', tuple }]);
    }
}
