import { RelationshipApi } from '@ory/keto-client-fetch';

import { getKetoError, getKetoRelationship, KETO_SUBJECT_ID } from '@mocks/keto-ory.mock';

import { RelationTupleService } from './relation-tuple.service';

const TUPLE = { namespace: 'Role', object: 'admin', relation: 'members_user', subjectId: KETO_SUBJECT_ID };
const RELATIONSHIP = { namespace: 'Role', object: 'admin', relation: 'members_user', subject_id: KETO_SUBJECT_ID };

describe('RelationTupleService', () => {
    const readApi = { getRelationships: vi.fn() };
    const writeApi = { createRelationship: vi.fn(), patchRelationships: vi.fn() };
    const service = new RelationTupleService(
        readApi as unknown as RelationshipApi,
        writeApi as unknown as RelationshipApi,
    );

    describe('RelationTupleService list', () => {
        it('should throw the error of Keto', async () => {
            const error = getKetoError(400);
            readApi.getRelationships.mockRejectedValue(error);

            await expect(service.list({})).rejects.toBe(error);
        });

        it('should drop empty filters and answer an empty page', async () => {
            readApi.getRelationships.mockResolvedValue({ next_page_token: '' });

            const page = await service.list({ namespace: 'Role', object: '', relation: '', subjectId: '' });

            expect(page).toStrictEqual({ data: [], nextPageToken: undefined });
            expect(readApi.getRelationships).toHaveBeenCalledWith({
                namespace: 'Role',
                pageSize: 50,
                pageToken: undefined,
            });
        });

        it('should filter by subject set and return the next page', async () => {
            const subjectSet = { namespace: 'Group', object: 'devs', relation: 'members_user' };
            readApi.getRelationships.mockResolvedValue({
                relation_tuples: [getKetoRelationship(), getKetoRelationship({ subject_set: subjectSet })],
                next_page_token: 'next',
            });

            const page = await service.list({
                subjectSetNamespace: 'Group',
                subjectSetObject: 'devs',
                subjectSetRelation: 'members_user',
                pageToken: 'current',
            });

            expect(page).toStrictEqual({
                data: [TUPLE, { namespace: 'Role', object: 'admin', relation: 'members_user', subjectSet }],
                nextPageToken: 'next',
            });
            expect(readApi.getRelationships).toHaveBeenCalledWith({
                subjectSetNamespace: 'Group',
                subjectSetObject: 'devs',
                subjectSetRelation: 'members_user',
                pageSize: 50,
                pageToken: 'current',
            });
        });

        it('should keep the empty relation of a subject set, which is the object itself', async () => {
            readApi.getRelationships.mockResolvedValue({ relation_tuples: [] });

            await service.list({ subjectSetNamespace: 'Group', subjectSetObject: 'devs', subjectSetRelation: '' });

            expect(readApi.getRelationships).toHaveBeenCalledWith({
                subjectSetNamespace: 'Group',
                subjectSetObject: 'devs',
                subjectSetRelation: '',
                pageSize: 50,
                pageToken: undefined,
            });
        });
    });

    describe('RelationTupleService create', () => {
        it('should throw the error of Keto', async () => {
            const error = getKetoError(400);
            writeApi.createRelationship.mockRejectedValue(error);

            await expect(service.create(TUPLE)).rejects.toBe(error);
        });

        it('should create it with the write API', async () => {
            writeApi.createRelationship.mockResolvedValue(getKetoRelationship());

            const tuple = await service.create(TUPLE);

            expect(tuple).toStrictEqual(TUPLE);
            expect(writeApi.createRelationship).toHaveBeenCalledWith({ createRelationshipBody: RELATIONSHIP });
        });
    });

    describe('RelationTupleService patch', () => {
        it('should throw the error of Keto', async () => {
            const error = getKetoError(404);
            writeApi.patchRelationships.mockRejectedValue(error);

            await expect(service.patch([{ action: 'delete', tuple: TUPLE }])).rejects.toBe(error);
        });

        it('should insert and delete in one patch', async () => {
            const subjectSet = { namespace: 'Group', object: 'devs', relation: '' };
            writeApi.patchRelationships.mockResolvedValue(undefined);

            await service.patch([
                { action: 'insert', tuple: TUPLE },
                {
                    action: 'delete',
                    tuple: { namespace: 'Role', object: 'admin', relation: 'members_group', subjectSet },
                },
            ]);

            expect(writeApi.patchRelationships).toHaveBeenCalledTimes(1);
            expect(writeApi.patchRelationships).toHaveBeenCalledWith({
                relationshipPatch: [
                    { action: 'insert', relation_tuple: RELATIONSHIP },
                    {
                        action: 'delete',
                        relation_tuple: {
                            namespace: 'Role',
                            object: 'admin',
                            relation: 'members_group',
                            subject_set: subjectSet,
                        },
                    },
                ],
            });
        });
    });
});
