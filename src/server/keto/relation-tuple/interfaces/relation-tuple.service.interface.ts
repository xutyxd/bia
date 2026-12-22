import { RelationTuple, RelationTuplePage, RelationTuplePatch, RelationTuplesQuery } from '../../../../package';

export interface IRelationTupleService {
    list: (query: RelationTuplesQuery) => Promise<RelationTuplePage>;
    create: (tuple: RelationTuple) => Promise<RelationTuple>;
    /** Every change, or none */
    patch: (changes: RelationTuplePatch) => Promise<void>;
}
