import { injectable } from 'inversify';
import { IHealthCheckService } from '../interfaces/health-check.service.interface';

@injectable()
export class HealthCheckService implements IHealthCheckService {
    private readonly uptime: Date;

    constructor() {
        this.uptime = new Date();
    }

    public get() {
        return {
            timestamp: new Date().toISOString(),
            uptime: (new Date().getTime() - this.uptime.getTime()) / 1000,
        };
    }
}
