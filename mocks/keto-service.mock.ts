import { vi } from 'vitest';

export function getRelationTupleService() {
    return {
        list: vi.fn(),
        create: vi.fn(),
        patch: vi.fn(),
    };
}

export function getPermissionService() {
    return {
        check: vi.fn(),
        checkBatch: vi.fn(),
        expand: vi.fn(),
    };
}

export function getNamespaceService() {
    return {
        list: vi.fn(),
    };
}

export function getGraphService() {
    return {
        get: vi.fn(),
    };
}
