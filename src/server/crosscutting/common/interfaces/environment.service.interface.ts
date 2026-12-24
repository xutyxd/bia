export interface IEnvironmentService {
    /** Port the server listens on */
    readonly serverPort: string;
    /** URL the server reaches itself with while rendering (SSR) */
    readonly ssrUrl: string;
    /** URL users open in the browser */
    readonly publicUrl: string;
    /** Origins of other frontends that can call the API from the browser */
    readonly allowedOrigins: string[];
    /** Kratos public API, reached from the server */
    readonly kratosPublicUrl: string;
    /** Kratos public API, reached from the browser */
    readonly kratosBrowserUrl: string;
    /** Kratos admin API, only reachable inside the cluster */
    readonly kratosAdminUrl: string;
    /** Hydra admin API, only reachable inside the cluster */
    readonly hydraAdminUrl: string;
    /** JSON Web Key sets Hydra signs with: Hydra can not list them */
    readonly hydraKeySets: string[];
    /** Keto read API, only reachable inside the cluster */
    readonly ketoReadUrl: string;
    /** Keto write API, only reachable inside the cluster */
    readonly ketoWriteUrl: string;
    /** Ory Permission Language file Keto loads (namespaces.keto.ts), to know its namespaces and relations */
    readonly ketoNamespacesFile: string;
    /** Object of the Keto namespace Application that represents this app */
    readonly ketoApplication: string;
    /** Least important level that is written: info, warn or error. The audit does not depend on it */
    readonly logLevel: string;
    /** `json` for whatever collects the logs, `text` for a terminal */
    readonly logFormat: string;
    /** Whether the audit has the email, address and browser of who acts, besides its id */
    readonly auditPersonalData: boolean;
    /** Header (lowercase) where the proxy leaves the address of the user. Without it, the one of the connection */
    readonly clientIpHeader?: string;
    /** Release that runs. Only the image has it */
    readonly appVersion?: string;
    /** Commit the image was built from */
    readonly appRevision?: string;
}
