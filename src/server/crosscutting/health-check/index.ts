import { ContainerModule } from 'inversify';

import { IHealthCheckController } from './interfaces/health-check.controller.interface';
import { IHealthCheckService } from './interfaces/health-check.service.interface';

import { HealthCheckTokens } from './health-check.tokens';
import { HealthCheckService } from './services/health-check.service';
import { HealthCheckController } from './controllers/health-check.controller';

const healthCheckModule = new ContainerModule(({ bind }) => {
    bind<IHealthCheckService>(HealthCheckTokens.IHealthCheckService).to(HealthCheckService);
    bind<IHealthCheckController>(HealthCheckTokens.IHealthCheckController).to(HealthCheckController);
});

export { healthCheckModule, IHealthCheckController, HealthCheckTokens };
