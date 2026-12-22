import { RelationTuple } from '@package';

const TUPLE = /^([^:#@\s]+):([^#@\s]+)#([^@\s]+)@(\S+)$/;
const SUBJECT_SET = /^([^:#@\s]+):([^#@\s]+)(?:#(\S*))?$/;

/**
 * A tuple in the notation of Keto (`Resource:doc#viewers@Group:devs#members` or `Group:devs#members_user@<id>`).
 * A subject with `:` is a subject set. undefined when it is not a tuple
 */
export function parseTuple(text: string): RelationTuple | undefined {
    const [, namespace, object, relation, subject] = text.trim().match(TUPLE) ?? [];

    if (!subject) {
        return undefined;
    }

    const set = subject.includes(':') ? subject.match(SUBJECT_SET) : undefined;

    if (subject.includes(':') && !set) {
        return undefined;
    }

    return set
        ? { namespace, object, relation, subjectSet: { namespace: set[1], object: set[2], relation: set[3] ?? '' } }
        : { namespace, object, relation, subjectId: subject };
}
