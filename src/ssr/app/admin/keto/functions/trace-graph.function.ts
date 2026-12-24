import { IGraphEdge, IGraphTrace, IRelationGraph } from '../interfaces/relation-graph.interface';

type Direction = 'down' | 'up';

/** Walks the cables from the given ones. Each cable once: groups can contain each other */
function walk({ edges }: IRelationGraph, start: IGraphEdge[], direction: Direction): IGraphTrace {
    const near = new Map<string, IGraphEdge[]>();
    const visited = new Set(start);

    edges.forEach((edge) => {
        const node = direction === 'down' ? edge.source : edge.target;
        near.set(node, [...(near.get(node) ?? []), edge]);
    });

    // A Set also iterates what is added meanwhile
    for (const edge of visited) {
        const next = near.get(direction === 'down' ? edge.target : edge.source) ?? [];

        next.filter((other) => {
            const [input, output] = direction === 'down' ? [edge, other] : [other, edge];

            // What enters by one cable goes out by the others, unless the way out only takes one relation
            return !output.gate || output.gate === input.relation;
        }).forEach((other) => visited.add(other));
    }

    return {
        nodes: new Set([...visited].flatMap(({ source, target }) => [source, target])),
        edges: new Set([...visited].map(({ key }) => key)),
    };
}

export function joinTraces(...traces: IGraphTrace[]): IGraphTrace {
    return {
        nodes: new Set(traces.flatMap(({ nodes }) => [...nodes])),
        edges: new Set(traces.flatMap(({ edges }) => [...edges])),
    };
}

/** What a node reaches (down) or what reaches it (up), itself included */
export function traceNode(graph: IRelationGraph, key: string, direction: Direction): IGraphTrace {
    const start = graph.edges.filter(({ source, target }) => (direction === 'down' ? source : target) === key);
    const trace = walk(graph, start, direction);

    return { ...trace, nodes: trace.nodes.add(key) };
}

/** Who goes through a cable and where it ends up */
export function traceEdge(graph: IRelationGraph, edge: IGraphEdge): IGraphTrace {
    return joinTraces(walk(graph, [edge], 'up'), walk(graph, [edge], 'down'));
}

/** The way from one node to another, if there is one */
export function tracePath(graph: IRelationGraph, from: string, to: string): IGraphTrace {
    const down = traceNode(graph, from, 'down');
    const up = traceNode(graph, to, 'up');

    return {
        nodes: new Set([...down.nodes].filter((key) => up.nodes.has(key))),
        edges: new Set([...down.edges].filter((key) => up.edges.has(key))),
    };
}
