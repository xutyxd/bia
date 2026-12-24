import { EnvironmentService } from './environment.service';

describe('EnvironmentService', () => {
    describe('EnvironmentService instance', () => {
        beforeEach(() => {
            // Clean on every test
            process.env = {};
        });
        it('should instance', () => {
            const instance = new EnvironmentService();

            expect(instance).instanceOf(EnvironmentService);
        });

        it('should set default value for server port', () => {
            const instance = new EnvironmentService();

            expect(instance.serverPort).toBe('4200');
        });

        it('should set value for server port', () => {
            process.env['SERVER_PORT'] = '4000';
            const instance = new EnvironmentService();

            expect(instance.serverPort).toBe('4000');
        });

        it('should set default value for ssr url', () => {
            const instance = new EnvironmentService();

            expect(instance.ssrUrl).toBe('http://localhost:4200');
        });

        it('should set default value for ssr url mixed with defined port', () => {
            process.env['SERVER_PORT'] = '4000';
            const instance = new EnvironmentService();

            expect(instance.ssrUrl).toBe('http://localhost:4000');
        });

        it('should set value for ssr url mixed with defined port', () => {
            process.env['SSR_URL'] = 'https://bia';
            process.env['SERVER_PORT'] = '4000';
            const instance = new EnvironmentService();

            expect(instance.ssrUrl).toBe('https://bia:4000');
        });

        it.each([
            ['publicUrl', 'http://localhost:4200'],
            ['kratosPublicUrl', 'http://localhost:4433'],
            ['kratosAdminUrl', 'http://localhost:4434'],
            ['ketoReadUrl', 'http://localhost:4466'],
            ['ketoApplication', 'bia'],
            ['logLevel', 'info'],
            ['logFormat', 'json'],
            ['auditPersonalData', true],
            ['clientIpHeader', undefined],
        ] as const)('should set default value for %s', (key, expected) => {
            const instance = new EnvironmentService();

            expect(instance[key]).toBe(expected);
        });

        it.each([
            ['PUBLIC_URL', 'publicUrl'],
            ['KRATOS_PUBLIC_URL', 'kratosPublicUrl'],
            ['KRATOS_BROWSER_URL', 'kratosBrowserUrl'],
            ['KRATOS_ADMIN_URL', 'kratosAdminUrl'],
            ['KETO_READ_URL', 'ketoReadUrl'],
            ['KETO_APPLICATION', 'ketoApplication'],
            ['LOG_LEVEL', 'logLevel'],
            ['LOG_FORMAT', 'logFormat'],
            ['CLIENT_IP_HEADER', 'clientIpHeader'],
            ['APP_VERSION', 'appVersion'],
            ['APP_REVISION', 'appRevision'],
        ] as const)('should read %s', (variable, key) => {
            process.env[variable] = 'https://value';
            const instance = new EnvironmentService();

            expect(instance[key]).toBe('https://value');
        });

        it('should leave personal data out of the audit', () => {
            process.env['AUDIT_PERSONAL_DATA'] = 'false';

            expect(new EnvironmentService().auditPersonalData).toBe(false);
        });

        it('should not allow other origins by default', () => {
            expect(new EnvironmentService().allowedOrigins).toStrictEqual([]);
        });

        it('should read the list of allowed origins', () => {
            process.env['ALLOWED_ORIGINS'] = 'https://a.dev, https://b.dev';

            expect(new EnvironmentService().allowedOrigins).toStrictEqual(['https://a.dev', 'https://b.dev']);
        });

        it('should use the public url of Kratos for the browser when there is no other', () => {
            process.env['KRATOS_PUBLIC_URL'] = 'https://kratos';
            const instance = new EnvironmentService();

            expect(instance.kratosBrowserUrl).toBe('https://kratos');
        });
    });
});
