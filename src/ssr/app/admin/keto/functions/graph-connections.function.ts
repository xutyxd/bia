import { KetoNamespace, RelationTuple } from '@package';

import { IGraphConnection, IGraphNode, IRelationGraph } from '../interfaces/relation-graph.interface';

import { accepts, edgeKey } from './build-graph.function';
import { traceNode } from './trace-graph.function';

function toTuple(source: IGraphNode, target: IGraphNode, relation: string, subjectRelation: string): RelationTuple {
    const tuple = { namespace: target.namespace!, object: target.name, relation };

    return source.namespace === undefined
        ? { ...tuple, subjectId: source.name }
        : { ...tuple, subjectSet: { namespace: source.namespace, object: source.name, relation: subjectRelation } };
}

/**
 * Relations of `target` where `source` can be plugged. The model says which; without it, the ones other objects of
 * its namespace use
 */
export function graphConnections(
    graph: IRelationGraph,
    model: KetoNamespace[],
    source: IGraphNode,
    target: IGraphNode,
): IGraphConnection[] {
    if (source.key === target.key || target.namespace === undefined || source.members.length || target.members.length) {
        return [];
    }

    const declared = model.find(({ name }) => name === target.namespace);
    const used = new Set(
        graph.nodes.filter(({ namespace }) => namespace === target.namespace).flatMap(({ ports }) => ports),
    );
    const relations = declared?.relations ?? [...used].sort().map((name) => ({ name, subjects: [] }));

    const existing = new Set(graph.edges.map(({ key }) => key));
    const loop = traceNode(graph, target.key, 'down').nodes.has(source.key);

    return relations
        .map((relation) => {
            // `SubjectSet<Group, "members">` asks for that relation of the subject
            const subjectRelation =
                relation.subjects.find((subject) => subject.namespace === source.namespace && subject.relation)
                    ?.relation ?? '';

            return { relation, subjectRelation };
        })
        .filter(({ relation, subjectRelation }) => accepts(model, relation, source, subjectRelation))
        .map(({ relation, subjectRelation }) => ({
            relation: relation.name,
            tuple: toTuple(source, target, relation.name, subjectRelation),
            loop,
        }))
        .filter(({ tuple }) => !existing.has(edgeKey(tuple)));
}
