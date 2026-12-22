import { HealthCheckService } from './health-check.service';

describe('HealthCheckService', () => {
    describe('HealthCheckService instance', () => {
        it('should instance', () => {
            const instance = new HealthCheckService();

            expect(instance).toBeInstanceOf(HealthCheckService);
        });
    });
});
