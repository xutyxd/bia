import { GRAPH_SIZE } from '../consts/graph-size.const';
import { IGraphBox, IGraphCable, IGraphLayout, IGraphSection } from '../interfaces/graph-layout.interface';
import { IGraphEdge, IGraphNode, IRelationGraph } from '../interfaces/relation-graph.interface';

import { rankGraph } from './rank-graph.function';

/** Something that takes room in a column: a node, or the way a cable leaves between the nodes to go further */
interface IItem {
    key: string;
    node?: IGraphNode;
    y: number;
    height: number;
}

/** A stretch of cable between two consecutive columns, by the height where it is plugged in each item */
interface ILink {
    from: IItem;
    fromY: number;
    to: IItem;
    toY: number;
}

const MARGIN = 40;
/** For the titles of the sections, and for the controls */
const TOP = 72;
const BOTTOM = 96;
const NODE_GAP = 20;
/** Between what has nothing to do with each other */
const ISLAND_GAP = 44;
/** Between cables that pass by, and between them and the nodes */
const LANE_GAP = { cable: 8, node: 16 };
/** Between columns: more cables need more room to be told apart */
const COLUMN_GAP = { min: 52, max: 140, perCable: 3 };
const SWEEPS = 12;

export function nodeHeight({ ports, permissions }: IGraphNode): number {
    const { header, port, light, padding } = GRAPH_SIZE;

    return (
        header +
        (ports.length ? ports.length * port + padding * 2 : 0) +
        (permissions.length ? Math.ceil(permissions.length / 2) * light + padding * 2 : 0)
    );
}

/** Height of the input of a relation, from the top of its node. Without relation, the one of the header */
export function portOffset({ ports }: IGraphNode, relation?: string): number {
    const { header, port, padding } = GRAPH_SIZE;
    const index = relation === undefined ? -1 : ports.indexOf(relation);

    return index < 0 ? header / 2 : header + padding + (index + 0.5) * port;
}

/** Places the items as close as possible to where they want to be, in their order and without overlapping */
function settle(items: IItem[], wanted: Map<IItem, number>) {
    const gaps = items.map(({ node }, index) => {
        const previous = items[index - 1]?.node;

        return node && previous ? NODE_GAP : node || previous ? LANE_GAP.node : LANE_GAP.cable;
    });
    const offsets: number[] = [];

    items.forEach((_, index) => {
        offsets[index] = index ? offsets[index - 1] + items[index - 1].height + gaps[index] : 0;
    });

    // Items that would overlap move together, to the average of what they want
    const blocks: { sum: number; count: number }[] = [];

    items.forEach((item, index) => {
        blocks.push({ sum: wanted.get(item)! - offsets[index], count: 1 });

        while (blocks.length > 1 && blocks.at(-2)!.sum / blocks.at(-2)!.count > blocks.at(-1)!.sum / blocks.at(-1)!.count) {
            const { sum, count } = blocks.pop()!;
            blocks.at(-1)!.sum += sum;
            blocks.at(-1)!.count += count;
        }
    });

    let index = 0;

    blocks.forEach(({ sum, count }) => {
        for (const end = index + count; index < end; index++) {
            items[index].y = sum / count + offsets[index];
        }
    });
}

/** How bad a drawing is: how many times its cables cross, and between two with the same, how far they climb */
function mess(gaps: ILink[][]) {
    let crossings = 0;
    let climb = 0;

    for (const links of gaps) {
        const ends = links.map(({ from, fromY, to, toY }) => [from.y + fromY, to.y + toY]);

        ends.forEach(([start, end], index) => {
            climb += Math.abs(start - end);

            for (let other = index + 1; other < ends.length; other++) {
                crossings += (start - ends[other][0]) * (end - ends[other][1]) < 0 ? 1 : 0;
            }
        });
    }

    return { crossings, climb };
}

/** Orders each column by the average height of what it is joined to, back and forth, and keeps the best drawing */
function untangle(columns: IItem[][], links: ILink[]) {
    const joined = new Map(columns.flat().map((item) => [item, { before: [] as ILink[], after: [] as ILink[] }]));
    const gaps = columns.slice(1).map((column) => {
        const items = new Set(column);

        return links.filter(({ to }) => items.has(to));
    });

    links.forEach((link) => {
        joined.get(link.from)!.after.push(link);
        joined.get(link.to)!.before.push(link);
    });

    const pull = (item: IItem, side: 'before' | 'after' | 'both') => {
        const { before, after } = joined.get(item)!;
        const heights = [
            ...(side === 'after' ? [] : before.map(({ from, fromY, toY }) => from.y + fromY - toY)),
            ...(side === 'before' ? [] : after.map(({ to, toY, fromY }) => to.y + toY - fromY)),
        ];

        return heights.length ? heights.reduce((sum, height) => sum + height, 0) / heights.length : item.y;
    };

    const sweep = (column: IItem[], side: 'before' | 'after' | 'both', sort: boolean) => {
        const wanted = new Map(column.map((item) => [item, pull(item, side)]));

        if (sort) {
            column.sort((a, b) => wanted.get(a)! + a.height / 2 - (wanted.get(b)! + b.height / 2));
        }

        settle(column, wanted);
    };

    let best = { crossings: Infinity, climb: Infinity };
    let order = columns.map((column) => [...column]);

    const place = (items: IItem[][]) =>
        columns.forEach((column, index) => {
            column.splice(0, column.length, ...items[index]);
            settle(column, new Map(column.map((item) => [item, 0])));
        });

    const keep = () => {
        const now = mess(gaps);

        if (now.crossings < best.crossings || (now.crossings === best.crossings && now.climb < best.climb)) {
            best = now;
            order = columns.map((column) => [...column]);
        }
    };

    // Where it starts decides where it ends: as they come, upside down and following the cables
    const natural = columns.map((column) => [...column]);
    const upsideDown = natural.map((column) => [...column].reverse());
    const followed = new Set<IItem>();
    const follow = (item: IItem) => {
        if (!followed.has(item)) {
            followed.add(item);
            joined.get(item)!.after.forEach(({ to }) => follow(to));
            joined.get(item)!.before.forEach(({ from }) => follow(from));
        }
    };

    columns.flat().forEach(follow);

    const following = natural.map((column) => [...followed].filter((item) => column.includes(item)));

    for (const start of [natural, upsideDown, following]) {
        place(start);

        for (let index = 0; index < SWEEPS && best.crossings; index++) {
            [...columns].reverse().forEach((column) => sweep(column, 'after', true));
            keep();
            columns.forEach((column) => sweep(column, 'before', true));
            keep();
        }
    }

    place(order);

    /** Times the cables of two neighbours cross each other, with the first one above */
    const between = (above: IItem, below: IItem) => {
        const count = (upper: number[], lower: number[]) =>
            upper.reduce((sum, height) => sum + lower.filter((other) => other < height).length, 0);
        const [first, second] = [joined.get(above)!, joined.get(below)!];

        return (
            count(first.before.map(({ from, fromY }) => from.y + fromY), second.before.map(({ from, fromY }) => from.y + fromY)) +
            count(first.after.map(({ to, toY }) => to.y + toY), second.after.map(({ to, toY }) => to.y + toY))
        );
    };

    // The averages miss what swapping two neighbours fixes
    for (let round = 0, swapped = true; swapped && round < SWEEPS; round++) {
        swapped = false;

        for (const column of columns) {
            for (let index = 1; index < column.length; index++) {
                const [above, below] = [column[index - 1], column[index]];

                if (between(below, above) < between(above, below)) {
                    column.splice(index - 1, 2, below, above);
                    swapped = true;
                }
            }

            settle(column, new Map(column.map((item) => [item, 0])));
        }
    }

    for (let index = 0; index < SWEEPS; index++) {
        columns.forEach((column) => sweep(column, 'both', false));
    }
}

/** Items that are joined, directly or through others. In the order of the first of each group */
function islands(items: Iterable<IItem>, links: ILink[]): Set<IItem>[] {
    const joined = new Map<IItem, IItem[]>();

    links.forEach(({ from, to }) => {
        joined.set(from, [...(joined.get(from) ?? []), to]);
        joined.set(to, [...(joined.get(to) ?? []), from]);
    });

    const seen = new Set<IItem>();
    const found: Set<IItem>[] = [];

    for (const first of items) {
        if (seen.has(first)) {
            continue;
        }

        const island = new Set([first]);

        // A set also goes through what is added meanwhile
        for (const item of island) {
            seen.add(item);
            joined.get(item)?.forEach((other) => island.add(other));
        }

        found.push(island);
    }

    return found;
}

/** Untangles each island on its own, one below the other */
function arrange(columns: IItem[][], items: Iterable<IItem>, links: ILink[]) {
    let top = TOP;

    for (const island of islands(items, links)) {
        untangle(
            columns.map((column) => column.filter((item) => island.has(item))),
            links.filter(({ from }) => island.has(from)),
        );

        const start = Math.min(...[...island].map(({ y }) => y));
        const end = Math.max(...[...island].map(({ y, height }) => y + height));

        island.forEach((item) => (item.y += top - start));
        top += end - start + ISLAND_GAP;
    }
}

const round = (value: number) => Math.round(value * 10) / 10;

function curve(x1: number, y1: number, x2: number, y2: number) {
    const bend = (x2 - x1) / 2;

    return `C ${[x1 + bend, y1, x2 - bend, y2, x2, y2].map(round).join(' ')}`;
}

/** Goes back below both nodes, to be told apart from the ones that go forward */
function loopCable(start: { x: number; y: number }, end: { x: number; y: number }, bottom: number): IGraphCable {
    const reach = 56;
    const middle = { x: (start.x + end.x) / 2, y: bottom };

    return {
        path: [
            `M ${round(start.x)} ${round(start.y)}`,
            `C ${[start.x + reach, start.y, start.x + reach, bottom, start.x, bottom].map(round).join(' ')}`,
            `L ${round(end.x)} ${round(bottom)}`,
            `C ${[end.x - reach, bottom, end.x - reach, end.y, end.x, end.y].map(round).join(' ')}`,
        ].join(' '),
        middle,
    };
}

/** Where everything goes. The same graph always gives the same drawing, and a new tuple moves as little as possible */
export function layoutGraph(graph: IRelationGraph): IGraphLayout {
    const ranks = rankGraph(graph);
    const nodes = new Map(graph.nodes.map((node) => [node.key, node]));
    const items = new Map<string, IItem>();
    const columns: IItem[][] = Array.from({ length: Math.max(0, ...ranks.values()) + 1 }, () => []);
    const links = new Map<string, ILink>();
    const ways = new Map<IGraphEdge, IItem[]>();

    const add = (key: string, column: number, node?: IGraphNode) => {
        const item = items.get(key) ?? { key, node, y: 0, height: node ? nodeHeight(node) : 0 };

        if (!items.has(key)) {
            items.set(key, item);
            columns[column].push(item);
        }

        return item;
    };

    graph.nodes.forEach((node) => add(node.key, ranks.get(node.key)!, node));

    for (const edge of graph.edges.filter(({ loop }) => !loop)) {
        const start = ranks.get(edge.source)!;
        const between = Array.from({ length: ranks.get(edge.target)! - start - 1 }, (_, index) => start + index + 1);
        // Cables that leave the same output go together until they have to part
        const way = [
            items.get(edge.source)!,
            ...between.map((column) => add(`${edge.source}#${edge.gate ?? ''}|${column}`, column)),
            items.get(edge.target)!,
        ];

        ways.set(edge, way);
        way.slice(1).forEach((to, index) => {
            const from = way[index];
            const fromY = from.node ? portOffset(from.node, edge.gate) : 0;
            const toY = to.node ? portOffset(to.node, edge.relation) : 0;

            links.set(`${from.key}:${fromY}>${to.key}:${toY}`, { from, fromY, to, toY });
        });
    }

    arrange(columns, items.values(), [...links.values()]);

    // Columns: as far apart as their cables need
    const xs: number[] = [];

    columns.forEach((column, index) => {
        const cables = [...links.values()].filter(({ from }) => columns[index - 1]?.includes(from)).length;
        const gap = Math.min(COLUMN_GAP.max, COLUMN_GAP.min + cables * COLUMN_GAP.perCable);

        xs.push(index ? xs[index - 1] + GRAPH_SIZE.width + gap : MARGIN);
    });

    const boxes = new Map(
        graph.nodes.map(({ key }): [string, IGraphBox] => {
            const { y, height } = items.get(key)!;

            return [key, { x: xs[ranks.get(key)!], y: round(y), height }];
        }),
    );

    const cables = new Map<string, IGraphCable>();
    let height = Math.max(0, ...[...boxes.values()].map((box) => box.y + box.height));

    for (const edge of graph.edges) {
        const source = boxes.get(edge.source)!;
        const target = boxes.get(edge.target)!;
        const start = {
            x: source.x + GRAPH_SIZE.width,
            y: source.y + portOffset(nodes.get(edge.source)!, edge.gate),
        };
        const end = { x: target.x, y: target.y + portOffset(nodes.get(edge.target)!, edge.relation) };

        if (edge.loop) {
            const bottom = Math.max(source.y + source.height, target.y + target.height) + NODE_GAP / 2;

            cables.set(edge.key, loopCable(start, end, bottom));
            height = Math.max(height, bottom);
            continue;
        }

        const path = [`M ${round(start.x)} ${round(start.y)}`];
        let last = start;

        ways.get(edge)!
            .slice(1, -1)
            .forEach(({ y }, index) => {
                const x = xs[ranks.get(edge.source)! + index + 1];

                path.push(curve(last.x, last.y, x, y), `L ${round(x + GRAPH_SIZE.width)} ${round(y)}`);
                last = { x: x + GRAPH_SIZE.width, y };
            });

        path.push(curve(last.x, last.y, end.x, end.y));
        cables.set(edge.key, {
            path: path.join(' '),
            // Where it passes between nodes, if it does, there is more room
            middle:
                last === start
                    ? { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }
                    : { x: last.x - GRAPH_SIZE.width / 2, y: last.y },
        });
    }

    const sections = columns.reduce<IGraphSection[]>((found, column, index) => {
        const kinds = column.flatMap(({ node }) => (node ? [node.kind] : []));
        const kind = kinds[0];
        const previous = found.at(-1);
        const right = xs[index] + GRAPH_SIZE.width;

        if (previous && (!kind || previous.kind === kind)) {
            previous.width = right - previous.x;
        } else if (kind) {
            found.push({ kind, x: xs[index], width: GRAPH_SIZE.width });
        }

        return found;
    }, []);

    return {
        width: (xs.at(-1) ?? 0) + GRAPH_SIZE.width + MARGIN,
        height: height + BOTTOM,
        sections,
        boxes,
        cables,
    };
}
