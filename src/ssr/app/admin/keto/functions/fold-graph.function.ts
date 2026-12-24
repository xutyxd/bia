import { IGraphEdge, IGraphNode, IRelationGraph } from '../interfaces/relation-graph.interface';

/** Fewer are clearer one by one */
const MIN_MEMBERS = 5;

/**
 * Folds the nodes at the ends that have exactly the same cables: the forty people of a group are one card that says
 * forty. `unfolded` are the keys of the folded nodes to show open
 */
export function foldGraph({ nodes, edges }: IRelationGraph, unfolded: ReadonlySet<string>): IRelationGraph {
    const cables = new Map(nodes.map(({ key }) => [key, { inputs: [] as IGraphEdge[], outputs: [] as IGraphEdge[] }]));

    edges.forEach((edge) => {
        cables.get(edge.source)!.outputs.push(edge);
        cables.get(edge.target)!.inputs.push(edge);
    });

    const alike = new Map<string, IGraphNode[]>();

    for (const node of nodes) {
        const { inputs, outputs } = cables.get(node.key)!;

        // Only the ends: what is in the middle is what explains the graph
        if (!inputs.length !== !outputs.length) {
            const plugs = [
                ...inputs.map(({ source, gate = '', relation }) => `${source}#${gate}>${relation}`),
                ...outputs.map(({ target, gate = '', relation }) => `${gate}>${target}#${relation}`),
            ].sort();
            const key = `=${node.namespace ?? '@'} ${plugs.join(' ')}`;

            alike.set(key, [...(alike.get(key) ?? []), node]);
        }
    }

    const folded = new Map<string, IGraphNode>();

    alike.forEach((members, key) => {
        if (members.length >= MIN_MEMBERS && !unfolded.has(key)) {
            const fold: IGraphNode = { ...members[0], key, members };
            members.forEach((member) => folded.set(member.key, fold));
        }
    });

    const joined = new Map<string, IGraphEdge>();

    for (const edge of edges) {
        const source = folded.get(edge.source)?.key ?? edge.source;
        const target = folded.get(edge.target)?.key ?? edge.target;
        const key =
            source === edge.source && target === edge.target
                ? edge.key
                : `${target}#${edge.relation} ${source}#${edge.gate ?? ''}`;
        const same = joined.get(key);

        joined.set(
            key,
            same ? { ...same, tuples: [...same.tuples, ...edge.tuples] } : { ...edge, key, source, target },
        );
    }

    return {
        nodes: [...new Set(nodes.map((node) => folded.get(node.key) ?? node))],
        edges: [...joined.values()],
    };
}
