import { IRelationGraph } from '../interfaces/relation-graph.interface';

/**
 * Column of each node: who on the left, on what on the right and what joins them in between. A cable always goes to a
 * later column, except the ones that close a loop
 */
export function rankGraph({ nodes, edges }: IRelationGraph): Map<string, number> {
    const kinds = new Map(nodes.map(({ key, kind }) => [key, kind]));
    const inputs = new Map(nodes.map(({ key }) => [key, [] as string[]]));

    edges.filter(({ loop }) => !loop).forEach(({ source, target }) => inputs.get(target)!.push(source));

    const place = (floors: { who: number; via: number; what: number }) => {
        const ranks = new Map<string, number>();
        const rank = (key: string): number => {
            const known = ranks.get(key);

            if (known !== undefined) {
                return known;
            }

            const value = Math.max(floors[kinds.get(key)!], ...inputs.get(key)!.map((source) => rank(source) + 1));
            ranks.set(key, value);

            return value;
        };

        nodes.forEach(({ key }) => rank(key));

        return ranks;
    };

    const last = (ranks: Map<string, number>, kind: string) =>
        Math.max(-1, ...nodes.filter((node) => node.kind === kind).map(({ key }) => ranks.get(key)!));

    const first = place({ who: 0, via: 0, what: 0 });
    const via = last(first, 'who') + 1;
    const joined = place({ who: 0, via, what: 0 });
    const what = Math.max(via, last(joined, 'via') + 1);

    return place({ who: 0, via, what });
}
