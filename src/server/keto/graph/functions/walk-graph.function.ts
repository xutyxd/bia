import { RelationGraph, RelationTuple } from '../../../../package';

import { ITupleSource, TupleNode } from '../interfaces';

interface ILimits {
    tuples: number;
    nodes: number;
}

/** Nodes asked at the same time */
const CONCURRENCY = 10;

export function nodeKey(node: TupleNode) {
    return JSON.stringify('subjectId' in node ? [node.subjectId] : [node.namespace, node.object]);
}

export function tupleKey({ namespace, object, relation, subjectId, subjectSet }: RelationTuple) {
    return JSON.stringify([
        namespace,
        object,
        relation,
        subjectSet ? [subjectSet.namespace, subjectSet.object, subjectSet.relation] : subjectId,
    ]);
}

/** What a tuple gives something on */
export function objectOf({ namespace, object }: RelationTuple): TupleNode {
    return { namespace, object };
}

/** Who a tuple gives it to */
export function subjectOf({ subjectId = '', subjectSet }: RelationTuple): TupleNode {
    return subjectSet ? { namespace: subjectSet.namespace, object: subjectSet.object } : { subjectId };
}

/**
 * What leads to a node and what the node leads to, tuple by tuple. Not the rest of what those lead to: that would
 * end up being everything. Groups can contain each other, so each node is visited once
 */
export async function walkGraph(source: ITupleSource, start: TupleNode, limits: ILimits): Promise<RelationGraph> {
    const tuples = new Map<string, RelationTuple>();
    let truncated = false;

    const walk = async (ask: ITupleSource['into'], next: (tuple: RelationTuple) => TupleNode) => {
        const visited = new Set([nodeKey(start)]);
        const pending = [start];

        while (pending.length) {
            const answers = await Promise.all(pending.splice(0, CONCURRENCY).map(ask));

            for (const tuple of answers.flatMap((answer) => answer.tuples)) {
                tuples.set(tupleKey(tuple), tuple);

                const node = next(tuple);

                // Nobody has anything on a subject id: it is an end
                if (!('subjectId' in node) && !visited.has(nodeKey(node))) {
                    visited.add(nodeKey(node));
                    pending.push(node);
                }
            }

            const full = tuples.size > limits.tuples || (visited.size > limits.nodes && pending.length > 0);
            truncated ||= full || answers.some((answer) => answer.truncated);

            if (full) {
                break;
            }
        }
    };

    await walk(source.into, subjectOf);
    await walk(source.from, objectOf);

    return { tuples: [...tuples.values()].slice(0, limits.tuples), truncated };
}
