import { RelationTuple } from '@package';

/** Something that was plugged or unplugged while the graph was open, by whoever */
export interface IGraphChange {
    id: number;
    time: Date;
    action: 'insert' | 'delete';
    tuple: RelationTuple;
}
