export interface IBiaApiClientOptions {
    /**
     * Session cookie of the user, only when calling from a server. Browsers send it by themselves.
     */
    cookie?: string;
    /** Called when the session does not exist or has expired, besides rejecting the call */
    onUnauthenticated?: (path: string) => void;
}
