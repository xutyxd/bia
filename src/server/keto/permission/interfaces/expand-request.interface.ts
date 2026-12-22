/** Query of the request: numbers come as text */
export interface IExpandRequest {
    namespace: string;
    object: string;
    relation: string;
    maxDepth?: string;
}
