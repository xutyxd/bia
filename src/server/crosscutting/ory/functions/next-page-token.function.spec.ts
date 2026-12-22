import { nextPageToken } from './next-page-token.function';

const getResponse = (link?: string) => ({ headers: new Headers(link ? { link } : {}) });

describe('nextPageToken', () => {
    it('should return undefined without link header', () => {
        expect(nextPageToken(getResponse())).toBeUndefined();
    });

    it('should return undefined in the last page', () => {
        const response = getResponse('</admin/identities?page_size=25&page_token=abc>; rel="first"');

        expect(nextPageToken(response)).toBeUndefined();
    });

    it('should return undefined when the link has no token', () => {
        expect(nextPageToken(getResponse('</admin/identities?page=1>; rel="next"'))).toBeUndefined();
    });

    it('should return the token of the next page', () => {
        const response = getResponse(
            '</admin/identities?page_token=first>; rel="first",</admin/identities?page_token=second>; rel="next"',
        );

        expect(nextPageToken(response)).toBe('second');
    });
});
