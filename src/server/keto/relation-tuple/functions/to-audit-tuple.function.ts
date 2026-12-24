import { RelationTuple } from '../../../../package';

/** Tuple as fields of the audit. The subject is written like in Keto: an id or `namespace:object#relation` */
export function toAuditTuple({ namespace, object, relation, subjectId, subjectSet }: RelationTuple) {
    return {
        tuple_namespace: namespace,
        tuple_object: object,
        tuple_relation: relation,
        tuple_subject:
            subjectId ??
            (subjectSet &&
                `${subjectSet.namespace}:${subjectSet.object}${subjectSet.relation ? `#${subjectSet.relation}` : ''}`),
    };
}
