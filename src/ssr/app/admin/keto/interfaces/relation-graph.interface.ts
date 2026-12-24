import { RelationTuple } from '@package';

/** Part of the story a node tells, from left to right: who, through what, on what */
export type GraphKind = 'who' | 'via' | 'what';

/** What tuples can name: an object of a namespace, or a subject id (without namespace) */
export interface IGraphRef {
    namespace?: string;
    /** Object, or subject id */
    name: string;
}

export interface IGraphNode extends IGraphRef {
    key: string;
    kind: GraphKind;
    /** Relations with something plugged in: a row each */
    ports: string[];
    /** What Keto can be asked about it, only for what is at the end of the story */
    permissions: string[];
    /** Something accepts it as a subject: it has an output */
    output: boolean;
    /** Put on the table by hand: Keto does not know it until a tuple names it */
    draft: boolean;
    /** Nodes with exactly the same cables, folded in this one */
    members: IGraphNode[];
}

/** A tuple, or the same tuple of every member of a folded node */
export interface IGraphEdge {
    key: string;
    /** Subject of the tuple */
    source: string;
    /** Object of the tuple */
    target: string;
    relation: string;
    /** Only what enters the subject through this relation goes on (`Group:devs#members`) */
    gate?: string;
    tuples: RelationTuple[];
    /** The model accepts this kind of subject there. When it does not, Keto keeps the tuple and says nothing */
    expected: boolean;
    /** Goes back to something it comes from */
    loop: boolean;
}

export interface IRelationGraph {
    nodes: IGraphNode[];
    edges: IGraphEdge[];
}

export interface IGraphSelection {
    node?: string;
    edge?: string;
    /** With a node: who has this permission on it */
    permission?: string;
}

/** Part of a graph, by key */
export interface IGraphTrace {
    nodes: Set<string>;
    edges: Set<string>;
}

/** A way of plugging a node in another */
export interface IGraphConnection {
    relation: string;
    tuple: RelationTuple;
    /** It would close a loop */
    loop: boolean;
}
