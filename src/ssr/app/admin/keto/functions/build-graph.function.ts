import { KetoNamespace, RelationTuple } from '@package';

import { GraphKind, IGraphEdge, IGraphNode, IGraphRef, IRelationGraph } from '../interfaces/relation-graph.interface';

import { subjectSetText } from './tuple-text.function';

/** A subject id can look like an object (`User:ada`): they are not the same for Keto */
export function nodeKey({ namespace, name }: IGraphRef): string {
    return namespace === undefined ? `@${name}` : `${namespace}:${name}`;
}

export function objectRef({ namespace, object }: Pick<RelationTuple, 'namespace' | 'object'>): IGraphRef {
    return { namespace, name: object };
}

export function subjectRef({ subjectId = '', subjectSet }: RelationTuple): IGraphRef {
    return subjectSet ? objectRef(subjectSet) : { name: subjectId };
}

/** Same key, same tuple */
export function edgeKey(tuple: RelationTuple): string {
    const subject = tuple.subjectSet ? subjectSetText(tuple.subjectSet) : nodeKey(subjectRef(tuple));

    return `${nodeKey(objectRef(tuple))}#${tuple.relation} ${subject}`;
}

/** Whether a relation accepts a subject. A namespace without relations (User) is written as a subject id */
export function accepts(
    model: KetoNamespace[],
    { subjects }: KetoNamespace['relations'][number],
    { namespace }: IGraphRef,
    subjectRelation = '',
): boolean {
    return (
        !subjects.length ||
        subjects.some((subject) =>
            namespace === undefined
                ? !subject.relation && !model.find(({ name }) => name === subject.namespace)?.relations.length
                : subject.namespace === namespace && (!subject.relation || subject.relation === subjectRelation),
        )
    );
}

function isExpected(model: KetoNamespace[], tuple: RelationTuple) {
    const namespace = model.find(({ name }) => name === tuple.namespace);
    const relation = namespace?.relations.find(({ name }) => name === tuple.relation);

    // Without a model there is nothing to compare with
    return !namespace || (!!relation && accepts(model, relation, subjectRef(tuple), tuple.subjectSet?.relation));
}

function kindOf(model: KetoNamespace[], { namespace }: IGraphRef, inputs: number, outputs: number): GraphKind {
    if (namespace === undefined) {
        return 'who';
    }

    const declared = model.find(({ name }) => name === namespace);

    if (declared) {
        // Resources that inherit from resources are still the end of the story
        const contained = model.some(
            ({ name, relations }) =>
                name !== namespace &&
                relations.some(({ subjects }) => subjects.some((subject) => subject.namespace === namespace)),
        );

        return !declared.relations.length ? 'who' : contained ? 'via' : 'what';
    }

    return !inputs && outputs ? 'who' : outputs ? 'via' : 'what';
}

/** Marks the edges that go back to where they come from, so the rest can be walked without turning around */
function markLoops({ nodes, edges }: IRelationGraph) {
    const outgoing = new Map(nodes.map(({ key }) => [key, [] as IGraphEdge[]]));
    const state = new Map<string, 'open' | 'done'>();

    edges.forEach((edge) => outgoing.get(edge.source)!.push(edge));

    const visit = (key: string) => {
        state.set(key, 'open');

        for (const edge of outgoing.get(key)!) {
            edge.loop = state.get(edge.target) === 'open';

            if (!state.has(edge.target)) {
                visit(edge.target);
            }
        }

        state.set(key, 'done');
    };

    // From the outside in: a loop is closed as far as possible from who enters it
    const entered = new Set(edges.map(({ target }) => target));
    const starts = [...nodes].sort((a, b) => Number(entered.has(a.key)) - Number(entered.has(b.key)));

    starts.filter(({ key }) => !state.has(key)).forEach(({ key }) => !state.has(key) && visit(key));
}

/** The tuples as nodes and cables, always in the same order whatever the one of Keto. `drafts` are not in Keto yet */
export function buildGraph(tuples: RelationTuple[], model: KetoNamespace[], drafts: IGraphRef[] = []): IRelationGraph {
    const edges = tuples
        .map((tuple): IGraphEdge => {
            const gate = tuple.subjectSet?.relation;
            const permissions = model.find(({ name }) => name === tuple.subjectSet?.namespace)?.permissions;

            return {
                key: edgeKey(tuple),
                source: nodeKey(subjectRef(tuple)),
                target: nodeKey(objectRef(tuple)),
                relation: tuple.relation,
                // A permission is computed from every relation
                gate: gate && !permissions?.includes(gate) ? gate : undefined,
                tuples: [tuple],
                expected: isExpected(model, tuple),
                loop: false,
            };
        })
        .sort((a, b) => a.key.localeCompare(b.key));

    const named = new Set(tuples.flatMap((tuple) => [nodeKey(objectRef(tuple)), nodeKey(subjectRef(tuple))]));
    const refs = new Map(
        [...tuples.flatMap((tuple) => [objectRef(tuple), subjectRef(tuple)]), ...drafts].map((ref) => [
            nodeKey(ref),
            ref,
        ]),
    );

    const nodes = [...refs]
        .map(([key, ref]): IGraphNode => {
            const inputs = edges.filter(({ target }) => target === key);
            const outputs = edges.filter(({ source }) => source === key);
            const declared = model.find(({ name }) => name === ref.namespace);
            const order = declared?.relations.map(({ name }) => name) ?? [];
            const kind = kindOf(model, ref, inputs.length, outputs.length);
            const used = new Set([
                ...inputs.map(({ relation }) => relation),
                ...outputs.flatMap(({ gate }) => (gate ? [gate] : [])),
            ]);

            return {
                ...ref,
                key,
                kind,
                // As the model declares them, and then the ones it does not know
                ports: [
                    ...order.filter((relation) => used.has(relation)),
                    ...[...used].filter((relation) => !order.includes(relation)).sort(),
                ],
                permissions: kind === 'what' ? (declared?.permissions ?? []) : [],
                output:
                    !declared ||
                    outputs.length > 0 ||
                    model.some(({ relations }) =>
                        relations.some(({ subjects }) =>
                            subjects.some(({ namespace }) => namespace === ref.namespace),
                        ),
                    ),
                draft: !named.has(key),
                members: [],
            };
        })
        .sort((a, b) => a.key.localeCompare(b.key));

    const graph = { nodes, edges };

    markLoops(graph);

    return graph;
}
