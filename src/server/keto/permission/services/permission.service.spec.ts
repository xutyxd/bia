import { performance } from 'node:perf_hooks';

import { PermissionApi } from '@ory/keto-client-fetch';

import { getKetoError, getKetoTree, KETO_SUBJECT_ID } from '@mocks/keto-ory.mock';

import { PermissionService } from './permission.service';

const CHECK = { namespace: 'Application', object: 'bia', relation: 'configure', subjectId: KETO_SUBJECT_ID };
const EXPAND = { namespace: 'Role', object: 'admin', relation: 'members_user' };

describe('PermissionService', () => {
    const permissionApi = { postCheckPermission: vi.fn(), expandPermissions: vi.fn() };
    const service = new PermissionService(permissionApi as unknown as PermissionApi);

    describe('PermissionService check', () => {
        it('should throw the error of Keto', async () => {
            const error = getKetoError(400);
            permissionApi.postCheckPermission.mockRejectedValue(error);

            await expect(service.check(CHECK)).rejects.toBe(error);
        });

        it('should answer a denial as a result', async () => {
            permissionApi.postCheckPermission.mockResolvedValue({ allowed: false });

            const result = await service.check(CHECK);

            expect(result.allowed).toBe(false);
        });

        it('should answer whether it is allowed and how long Keto took', async () => {
            vi.spyOn(performance, 'now').mockReturnValueOnce(1000).mockReturnValueOnce(1012.36);
            permissionApi.postCheckPermission.mockResolvedValue({ allowed: true });

            const result = await service.check({ ...CHECK, maxDepth: 3 });

            expect(result).toStrictEqual({ allowed: true, took: 12.4 });
            expect(permissionApi.postCheckPermission).toHaveBeenCalledWith({
                maxDepth: 3,
                postCheckPermissionBody: {
                    namespace: 'Application',
                    object: 'bia',
                    relation: 'configure',
                    subject_id: KETO_SUBJECT_ID,
                },
            });
        });

        it('should check a subject set', async () => {
            const subjectSet = { namespace: 'Role', object: 'admin', relation: 'members_user' };
            permissionApi.postCheckPermission.mockResolvedValue({ allowed: true });

            await service.check({ namespace: 'Application', object: 'bia', relation: 'configure', subjectSet });

            expect(permissionApi.postCheckPermission).toHaveBeenCalledWith({
                maxDepth: undefined,
                postCheckPermissionBody: {
                    namespace: 'Application',
                    object: 'bia',
                    relation: 'configure',
                    subject_set: subjectSet,
                },
            });
        });
    });

    describe('PermissionService expand', () => {
        it('should throw the error of Keto', async () => {
            const error = getKetoError(404);
            permissionApi.expandPermissions.mockRejectedValue(error);

            await expect(service.expand(EXPAND)).rejects.toBe(error);
        });

        it('should not send a max depth it was not given', async () => {
            permissionApi.expandPermissions.mockResolvedValue(getKetoTree());

            await service.expand({ ...EXPAND, maxDepth: '' });

            expect(permissionApi.expandPermissions).toHaveBeenCalledWith({ ...EXPAND, maxDepth: undefined });
        });

        it('should send the max depth as a number and answer the tree', async () => {
            permissionApi.expandPermissions.mockResolvedValue(
                getKetoTree({ type: 'union', children: [getKetoTree()] }),
            );

            const tree = await service.expand({ ...EXPAND, maxDepth: '3' });

            expect(permissionApi.expandPermissions).toHaveBeenCalledWith({ ...EXPAND, maxDepth: 3 });
            expect(tree).toStrictEqual({
                type: 'union',
                subjectId: KETO_SUBJECT_ID,
                subjectSet: undefined,
                children: [{ type: 'leaf', subjectId: KETO_SUBJECT_ID, subjectSet: undefined, children: undefined }],
            });
        });
    });
});
