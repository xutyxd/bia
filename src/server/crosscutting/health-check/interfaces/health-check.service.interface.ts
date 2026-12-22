import { IHealthCheck } from './health-check.interface';

export interface IHealthCheckService {
    get: () => IHealthCheck;
}
