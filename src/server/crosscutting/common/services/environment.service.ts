import { injectable } from 'inversify';

import { IEnvironmentService } from '../interfaces/environment.service.interface';

/** Values separated by commas */
const list = (value: string) =>
    value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

@injectable()
export class EnvironmentService implements IEnvironmentService {
    public readonly serverPort;
    public readonly ssrUrl;
    public readonly publicUrl;
    public readonly allowedOrigins;
    public readonly kratosPublicUrl;
    public readonly kratosBrowserUrl;
    public readonly kratosAdminUrl;
    public readonly hydraAdminUrl;
    public readonly hydraKeySets;
    public readonly ketoReadUrl;
    public readonly ketoWriteUrl;
    public readonly ketoNamespacesFile;
    public readonly ketoApplication;
    public readonly logLevel;
    public readonly logFormat;
    public readonly auditPersonalData;
    public readonly clientIpHeader;
    public readonly appVersion;
    public readonly appRevision;

    constructor() {
        this.serverPort = process.env['SERVER_PORT'] || '4200';
        this.ssrUrl = `${process.env['SSR_URL'] || 'http://localhost'}:${this.serverPort}`;
        this.publicUrl = process.env['PUBLIC_URL'] || 'http://localhost:4200';
        this.allowedOrigins = list(process.env['ALLOWED_ORIGINS'] || '');
        this.kratosPublicUrl = process.env['KRATOS_PUBLIC_URL'] || 'http://localhost:4433';
        this.kratosBrowserUrl = process.env['KRATOS_BROWSER_URL'] || this.kratosPublicUrl;
        this.kratosAdminUrl = process.env['KRATOS_ADMIN_URL'] || 'http://localhost:4434';
        this.hydraAdminUrl = process.env['HYDRA_ADMIN_URL'] || 'http://localhost:4445';
        this.hydraKeySets = list(process.env['HYDRA_KEY_SETS'] || 'hydra.openid.id-token,hydra.jwt.access-token');
        this.ketoReadUrl = process.env['KETO_READ_URL'] || 'http://localhost:4466';
        this.ketoWriteUrl = process.env['KETO_WRITE_URL'] || 'http://localhost:4467';
        this.ketoNamespacesFile = process.env['KETO_NAMESPACES_FILE'] || '';
        this.ketoApplication = process.env['KETO_APPLICATION'] || 'bia';
        this.logLevel = (process.env['LOG_LEVEL'] || 'info').toLowerCase();
        this.logFormat = (process.env['LOG_FORMAT'] || 'json').toLowerCase();
        this.auditPersonalData = process.env['AUDIT_PERSONAL_DATA'] !== 'false';
        this.clientIpHeader = process.env['CLIENT_IP_HEADER']?.toLowerCase() || undefined;
        this.appVersion = process.env['APP_VERSION'] || undefined;
        this.appRevision = process.env['APP_REVISION'] || undefined;
    }
}
