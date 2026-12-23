export interface IHealthCheck {
    timestamp: string;
    uptime: number;
    version?: string;
    revision?: string;
}
