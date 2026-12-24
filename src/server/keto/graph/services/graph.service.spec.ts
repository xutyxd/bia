import { GetRelationshipsRequest, Relationship, RelationshipApi } from '@ory/keto-client-fetch';

import { getKetoError, getKetoRelationship } from '@mocks/keto-ory.mock';
import { getNamespaceService } from '@mocks/keto-service.mock';

import { GraphService } from './graph.service';

const ROLE = { namespace: 'Role', object: 'admin', relation: '' };
const GRANT = getKetoRelationship({
    namespace: 'Application',
    object: 'bia',
    relation: 'app.configure',
    subject_id: undefined,
    subject_set: ROLE,
});
const OTHERS = Array.from({ length: 1000 }, (_, index) => getKetoRelationship({ object: `other-${index}` }));

describe('GraphService', () => {
    const readApi = { getRelationships: vi.fn() };
    const namespaceService = getNamespaceService();
    const service = new GraphService(readApi as unknown as RelationshipApi, namespaceService);

    /** Keto with more tuples than the limit: the first page never ends and the rest is found by filters */
    const answerMany = (tuples: Relationship[]) =>
        readApi.getRelationships.mockImplementation(async (query: GetRelationshipsRequest) => {
            const { namespace, object, subjectId, subjectSetObject, subjectSetRelation } = query;

            if (!namespace && !subjectId && !subjectSetObject) {
                return { relation_tuples: OTHERS, next_page_token: 'more' };
            }

            return {
                relation_tuples: tuples.filter((tuple) =>
                    namespace
                        ? tuple.namespace === namespace && tuple.object === object
                        : subjectId
                          ? tuple.subject_id === subjectId
                          : tuple.subject_set?.object === subjectSetObject &&
                            tuple.subject_set?.relation === subjectSetRelation,
                ),
            };
        });

    describe('GraphService get', () => {
        it('should throw the error of Keto', async () => {
            const error = getKetoError(500);
            readApi.getRelationships.mockRejectedValue(error);

            await expect(service.get({})).rejects.toBe(error);
        });

        it('should answer an empty graph', async () => {
            readApi.getRelationships.mockResolvedValue({});

            await expect(service.get({})).resolves.toStrictEqual({ tuples: [], truncated: false });
        });

        it('should bring every page, each tuple once', async () => {
            readApi.getRelationships
                .mockResolvedValueOnce({ relation_tuples: [GRANT], next_page_token: 'next' })
                .mockResolvedValueOnce({ relation_tuples: [GRANT, getKetoRelationship()], next_page_token: '' });

            const graph = await service.get({});

            expect(graph.truncated).toBe(false);
            expect(graph.tuples.map(({ namespace }) => namespace)).toStrictEqual(['Application', 'Role']);
            expect(readApi.getRelationships).toHaveBeenLastCalledWith({ pageSize: 500, pageToken: 'next' });
        });

        it('should stop at the limit', async () => {
            answerMany([]);

            const graph = await service.get({});

            expect(graph.tuples).toHaveLength(1000);
            expect(graph.truncated).toBe(true);
            expect(readApi.getRelationships).toHaveBeenCalledOnce();
        });

        it('should find what is around an object without asking again', async () => {
            readApi.getRelationships.mockResolvedValue({
                relation_tuples: [GRANT, getKetoRelationship(), getKetoRelationship({ object: 'other' })],
            });

            const graph = await service.get({ namespace: 'Role', object: 'admin' });

            expect(graph.tuples.map(({ object }) => object)).toStrictEqual(['admin', 'bia']);
            expect(readApi.getRelationships).toHaveBeenCalledOnce();
        });

        it('should ask Keto around an object when there are too many tuples, relation by relation', async () => {
            namespaceService.list.mockResolvedValue([
                { name: 'Role', relations: [{ name: 'members_user', subjects: [] }], permissions: ['isMember'] },
            ]);
            answerMany([GRANT, getKetoRelationship()]);

            const graph = await service.get({ namespace: 'Role', object: 'admin' });

            expect(graph.truncated).toBe(false);
            expect(graph.tuples.map(({ object }) => object)).toStrictEqual(['admin', 'bia']);
            ['', 'members_user', 'isMember'].forEach((subjectSetRelation) =>
                expect(readApi.getRelationships).toHaveBeenCalledWith({
                    subjectSetNamespace: 'Role',
                    subjectSetObject: 'admin',
                    subjectSetRelation,
                    pageSize: 500,
                    pageToken: undefined,
                }),
            );
        });

        it('should ask Keto around a subject id, also without a model', async () => {
            namespaceService.list.mockRejectedValue(new Error('ENOENT'));
            answerMany([GRANT, getKetoRelationship({ subject_id: 'ada' })]);

            const graph = await service.get({ subjectId: 'ada' });

            expect(graph.tuples.map(({ object }) => object)).toStrictEqual(['admin', 'bia']);
        });
    });
});
