/** Request of Hydra of a screen, or the status of the answer when it could not be read (404: expired or used) */
export interface IOAuth2State<T> {
    request: T | null;
    status: number;
}
