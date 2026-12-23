import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { HTTPServer } from '../../crosscutting/http-server/classes/http-server.class';
import { IHTTPMiddleware } from '../../crosscutting/http-server/interfaces';

import { GuidesController } from './guides.controller';

describe('GuidesController', () => {
    let folder: string;
    let server: HTTPServer;
    let allowed: boolean;

    const validateAdminPage: IHTTPMiddleware = {
        handle: (_request, response, next) => {
            if (allowed) {
                next();
                return;
            }

            response.status(303).header('Location', '/forbidden').send();
        },
    };
    const get = (path: string) => fetch(`http://localhost:${server.port}${path}`, { redirect: 'manual' });

    beforeAll(() => {
        folder = mkdtempSync(join(tmpdir(), 'guides-'));
        writeFileSync(join(folder, 'index.html'), 'Guides');
        server = new HTTPServer();
        server.controller.add(new GuidesController(validateAdminPage, folder));
        server.start();
    });

    afterAll(async () => {
        await server.close();
        rmSync(folder, { recursive: true });
    });

    describe('GuidesController routes', () => {
        it('should give the guides to who passes the check', async () => {
            allowed = true;

            for (const path of ['/guides/', '/guides/index.html']) {
                const response = await get(path);

                expect(response.status).toBe(200);
                expect(response.headers.get('Cache-Control')).toBe('private, no-cache');
                expect(await response.text()).toBe('Guides');
            }
        });

        it('should go to the first guide from the folder', async () => {
            allowed = true;

            const response = await get('/guides');

            expect(response.status).toBe(301);
            expect(response.headers.get('Location')).toBe('/guides/');
        });

        it('should not give any file to the rest', async () => {
            allowed = false;

            for (const path of ['/guides', '/guides/', '/guides/index.html', '/guides/none.html', '/GUIDES/index.html']) {
                const response = await get(path);

                expect(response.status).toBe(303);
                expect(await response.text()).toBe('');
            }
        });
    });
});
