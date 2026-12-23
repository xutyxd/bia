import { HealthCheckService } from './health-check.service';

describe('HealthCheckService', () => {
    describe('HealthCheckService instance', () => {
        it('should instance', () => {
            const instance = new HealthCheckService({});

            expect(instance).toBeInstanceOf(HealthCheckService);
        });
    });

    describe('HealthCheckService get', () => {
        it('should say the version and the commit that run', () => {
            const service = new HealthCheckService({ appVersion: '1.2.0', appRevision: 'abc' });

            expect(service.get()).toMatchObject({ version: '1.2.0', revision: 'abc' });
        });

        it('should leave them out when they are not known', () => {
            expect(Object.keys(new HealthCheckService({}).get())).toStrictEqual(['timestamp', 'uptime']);
        });
    });
});
