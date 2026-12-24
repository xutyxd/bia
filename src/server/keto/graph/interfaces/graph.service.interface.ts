import { RelationGraph, RelationGraphQuery } from '../../../../package';

export interface IGraphService {
    /** Every tuple, or the ones around a node. Never more than a screen can draw */
    get: (query: RelationGraphQuery) => Promise<RelationGraph>;
}
