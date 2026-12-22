import { ExpandedPermissionTree, Relationship, ResponseError } from '@ory/keto-client-fetch';

export const KETO_SUBJECT_ID = 'c5c8b8f3-2a7e-4d1f-9f4b-6a0b6f1f8e21';

export function getKetoRelationship(overrides: Partial<Relationship> = {}): Relationship {
    return {
        namespace: 'Role',
        object: 'admin',
        relation: 'members_user',
        subject_id: KETO_SUBJECT_ID,
        ...overrides,
    };
}

export function getKetoTree(overrides: Partial<ExpandedPermissionTree> = {}): ExpandedPermissionTree {
    return {
        type: 'leaf',
        tuple: getKetoRelationship(),
        ...overrides,
    };
}

/** Error thrown by the Keto client when the answer is not ok */
export function getKetoError(status: number, error: { reason?: string; message?: string } = {}) {
    return new ResponseError(new Response(JSON.stringify({ error }), { status }));
}
