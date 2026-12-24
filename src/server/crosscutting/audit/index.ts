import { ContainerModule } from 'inversify';

import { audit } from './functions/audit.function';
import { changedFields } from './functions/changed-fields.function';
import { redirectClient } from './functions/redirect-client.function';

import { IAuditTrail } from './interfaces/audit-trail.interface';

import { AuditTokens } from './audit.tokens';

import { AuditTrail } from './services/audit-trail.service';

const auditModule = new ContainerModule(({ bind }) => {
    bind<IAuditTrail>(AuditTokens.IAuditTrail).to(AuditTrail);
});

export { audit, auditModule, AuditTokens, changedFields, IAuditTrail, redirectClient };
