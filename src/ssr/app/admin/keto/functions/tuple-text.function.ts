import { RelationTuple, SubjectSet } from '@package';

/** `Group:devs#members`, or `Group:devs` when the relation is empty (the members of the object) */
export function subjectSetText({ namespace, object, relation }: SubjectSet): string {
    return relation ? `${namespace}:${object}#${relation}` : `${namespace}:${object}`;
}

/** The notation of Keto: `Resource:doc#viewers@Group:devs#members` */
export function tupleText(tuple: RelationTuple): string {
    const subject = tuple.subjectSet ? subjectSetText(tuple.subjectSet) : tuple.subjectId;

    return `${tuple.namespace}:${tuple.object}#${tuple.relation}@${subject}`;
}
