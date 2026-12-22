export interface IIdentityListRequest {
    search?: string;
    /** One id comes as text, several as a list */
    ids?: string | string[];
    pageToken?: string;
}
