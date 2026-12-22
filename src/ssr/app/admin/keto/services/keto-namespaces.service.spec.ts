import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getKetoNamespaces } from '@mocks/keto-app.mock';

import { KetoNamespacesService } from './keto-namespaces.service';

describe('KetoNamespacesService', () => {
    let authApi: ReturnType<typeof getAuthApi>;

    const load = async () => {
        const service = TestBed.inject(KetoNamespacesService);
        await TestBed.inject(ApplicationRef).whenStable();

        return service;
    };

    beforeEach(() => {
        authApi = getAuthApi();
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
    });

    describe('KetoNamespacesService namespaces', () => {
        it('should have none when the model is not known', async () => {
            authApi.admin.keto.namespaces.mockRejectedValue(new Error('Any'));

            const service = await load();

            expect(service.resource.error()).toBeDefined();
            expect(service.namespaces()).toStrictEqual([]);
        });

        it('should have the namespaces of the model', async () => {
            authApi.admin.keto.namespaces.mockResolvedValue(getKetoNamespaces());

            const service = await load();

            expect(service.namespaces().map(({ name }) => name)).toStrictEqual(['User', 'Group', 'Role']);
        });
    });

    describe('KetoNamespacesService relations', () => {
        it('should have none for an unknown namespace', async () => {
            authApi.admin.keto.namespaces.mockResolvedValue(getKetoNamespaces());

            const service = await load();

            expect(service.relations('Unknown')).toStrictEqual([]);
        });

        it('should have the relations of the namespace', async () => {
            authApi.admin.keto.namespaces.mockResolvedValue(getKetoNamespaces());

            const service = await load();

            expect(service.relations('Group').map(({ name }) => name)).toStrictEqual(['members', 'owners']);
        });
    });

    describe('KetoNamespacesService permissions', () => {
        it('should have none for an unknown namespace', async () => {
            authApi.admin.keto.namespaces.mockResolvedValue(getKetoNamespaces());

            const service = await load();

            expect(service.permissions('Unknown')).toStrictEqual([]);
        });

        it('should have the permissions of the namespace', async () => {
            authApi.admin.keto.namespaces.mockResolvedValue(getKetoNamespaces());

            const service = await load();

            expect(service.permissions('Group')).toStrictEqual(['manage']);
        });
    });
});
