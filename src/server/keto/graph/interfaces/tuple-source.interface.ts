import { RelationGraph, SubjectSet } from '../../../../package';

/** What tuples can name: a subject id, or an object of a namespace */
export type TupleNode = { subjectId: string } | Pick<SubjectSet, 'namespace' | 'object'>;

/** Where the tuples around a node come from */
export interface ITupleSource {
    /** Tuples of the node: who has something on it */
    into: (node: TupleNode) => Promise<RelationGraph>;
    /** Tuples whose subject is the node: on what it has something */
    from: (node: TupleNode) => Promise<RelationGraph>;
}
