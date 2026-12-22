import { getKetoRelationship, getKetoTree, KETO_SUBJECT_ID } from '@mocks/keto-ory.mock';

import { toExpandTree } from './to-expand-tree.function';

describe('toExpandTree', () => {
    it('should map a node without tuple nor children', () => {
        const tree = toExpandTree({ type: 'unspecified' });

        expect(tree).toStrictEqual({
            type: 'unspecified',
            subjectId: undefined,
            subjectSet: undefined,
            children: undefined,
        });
    });

    it('should drop empty subjects and an empty list of children', () => {
        const tree = toExpandTree(getKetoTree({ tuple: getKetoRelationship({ subject_id: '' }), children: [] }));

        expect(tree.subjectId).toBeUndefined();
        expect(tree.subjectSet).toBeUndefined();
        expect(tree.children).toBeUndefined();
    });

    it('should map a leaf with a subject id', () => {
        const tree = toExpandTree(getKetoTree());

        expect(tree).toStrictEqual({
            type: 'leaf',
            subjectId: KETO_SUBJECT_ID,
            subjectSet: undefined,
            children: undefined,
        });
    });

    it('should map the children recursively', () => {
        const subjectSet = { namespace: 'Role', object: 'admin', relation: 'members_user' };
        const ketoTree = getKetoTree({
            type: 'union',
            tuple: getKetoRelationship({ subject_id: undefined, subject_set: subjectSet }),
            children: [
                getKetoTree(),
                getKetoTree({
                    type: 'tuple_to_subject_set',
                    tuple: undefined,
                    children: [getKetoTree({ tuple: getKetoRelationship({ subject_id: 'nested' }) })],
                }),
            ],
        });

        const tree = toExpandTree(ketoTree);

        expect(tree).toStrictEqual({
            type: 'union',
            subjectId: undefined,
            subjectSet,
            children: [
                { type: 'leaf', subjectId: KETO_SUBJECT_ID, subjectSet: undefined, children: undefined },
                {
                    type: 'tuple_to_subject_set',
                    subjectId: undefined,
                    subjectSet: undefined,
                    children: [{ type: 'leaf', subjectId: 'nested', subjectSet: undefined, children: undefined }],
                },
            ],
        });
    });
});
