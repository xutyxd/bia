import { inject, injectable } from 'inversify';

import { CommonTokens, IEnvironmentService } from '../../common';

import { IHealthCheckService } from '../interfaces/health-check.service.interface';

@injectable()
export class HealthCheckService implements IHealthCheckService {
    private readonly uptime: Date;

    constructor(
        @inject(CommonTokens.IEnvironmentService)
        private readonly environment: Pick<IEnvironmentService, 'appVersion' | 'appRevision'>,
    ) {
        this.uptime = new Date();
    }

    public get() {
        const { appVersion, appRevision } = this.environment;

        return {
            timestamp: new Date().toISOString(),
            uptime: (new Date().getTime() - this.uptime.getTime()) / 1000,
            // Left out when the server does not run from an image
            ...(appVersion && { version: appVersion }),
            ...(appRevision && { revision: appRevision }),
        };
    }
}
