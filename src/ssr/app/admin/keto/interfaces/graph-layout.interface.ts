import { GraphKind } from './relation-graph.interface';

export interface IGraphBox {
    x: number;
    y: number;
    height: number;
}

export interface IGraphCable {
    path: string;
    /** Where to write about it */
    middle: { x: number; y: number };
}

/** Consecutive columns that tell the same part of the story */
export interface IGraphSection {
    kind: GraphKind;
    x: number;
    width: number;
}

export interface IGraphLayout {
    width: number;
    height: number;
    sections: IGraphSection[];
    /** By key of the node */
    boxes: Map<string, IGraphBox>;
    /** By key of the edge */
    cables: Map<string, IGraphCable>;
}
