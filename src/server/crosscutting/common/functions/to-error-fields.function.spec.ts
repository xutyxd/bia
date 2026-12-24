import { getOryError } from '@mocks/ory.mock';

import { toErrorFields } from './to-error-fields.function';

describe('toErrorFields', () => {
    it('should keep what is thrown without being an error', () => {
        expect(toErrorFields('text')).toStrictEqual({ error_message: 'text' });
        expect(toErrorFields({ a: 1 })).toStrictEqual({ error_message: '{"a":1}' });
    });

    it('should say what Ory answered, without the query of the url', () => {
        const error = getOryError(502);
        Object.defineProperty(error.response, 'url', { value: 'http://hydra/admin/login?login_challenge=secret' });

        const fields = toErrorFields(error);

        expect(fields).toMatchObject({ upstream_status: 502, upstream_url: 'http://hydra/admin/login' });
        expect(JSON.stringify(fields)).not.toContain('secret');
    });

    it('should use the code of a cause without message', () => {
        const cause = Object.assign(new Error(''), { code: 'ECONNREFUSED' });

        expect(toErrorFields(new Error('fetch failed', { cause }))).toMatchObject({ error_cause: 'ECONNREFUSED' });
    });
});
