import { readFile } from 'node:fs/promises';

import { NamespaceService } from './namespace.service';

vi.mock('node:fs/promises', () => ({ readFile: vi.fn() }));

const SOURCE = 'class User implements Namespace {}';

describe('NamespaceService', () => {
    const readFileMock = vi.mocked(readFile);

    describe('NamespaceService list', () => {
        it('should answer no namespaces without the setting', async () => {
            const service = new NamespaceService({ ketoNamespacesFile: '' });

            const namespaces = await service.list();

            expect(namespaces).toStrictEqual([]);
            expect(readFileMock).not.toHaveBeenCalled();
        });

        it('should throw when the file cannot be read', async () => {
            const error = Object.assign(new Error('ENOENT: no such file or directory'), { code: 'ENOENT' });
            const service = new NamespaceService({ ketoNamespacesFile: '/etc/keto/namespaces.keto.ts' });
            readFileMock.mockRejectedValue(error);

            await expect(service.list()).rejects.toBe(error);
        });

        it('should answer the namespaces of the file', async () => {
            const service = new NamespaceService({ ketoNamespacesFile: '/etc/keto/namespaces.keto.ts' });
            readFileMock.mockResolvedValue(SOURCE);

            const namespaces = await service.list();

            expect(namespaces).toStrictEqual([{ name: 'User', relations: [], permissions: [] }]);
            expect(readFileMock).toHaveBeenCalledWith('/etc/keto/namespaces.keto.ts', 'utf8');
        });
    });
});
