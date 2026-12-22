import { getRequest } from '../../../../../mocks/request.mock';
import { getResponse } from '../../../../../mocks/response.mock';

import { ValidateQuery } from './validate-query.middleware';

describe('ValidateQuery', () => {
    describe('ValidateQuery instance', () => {
        it('should instance', () => {
            const instance = new ValidateQuery({});

            expect(instance).toBeInstanceOf(ValidateQuery);
        });
    });

    describe('Validate query handle', () => {
        it('should reject if any mandatory fields in the query are missing', () => {
            const schema = {
                type: 'object',
                properties: {
                    a: {
                        type: 'string',
                    },
                    b: {
                        type: 'string',
                    },
                },
                required: ['a'],
            };
            const request = getRequest({ query: {} });
            const response = getResponse();

            const expected = {
                message: 'Missing required field \"a\"',
                code: 'BAD_REQUEST',
                reason: 'Required fields are missing/malformed from request.',
            };
            const next = vi.fn();
            // Get instace
            const instance = new ValidateQuery(schema);
            // Call it
            instance.handle(request, response, next);

            expect(response.status).toHaveBeenCalledWith(400);
            expect(response.send).toHaveBeenCalledWith(expected);
            expect(next).not.toHaveBeenCalled();
        });

        it('should reject if any fields in the query are invalid', () => {
            const schema = {
                type: 'object',
                properties: {
                    a: {
                        type: 'string',
                    },
                },
                required: ['a'],
            };
            const request = getRequest({ query: { a: 0 } });
            const response = getResponse();

            const expected = {
                message: '"a" must be a string',
                code: 'BAD_REQUEST',
                reason: 'Required fields are missing/malformed from request.',
            };
            const next = vi.fn();
            // Get instace
            const instance = new ValidateQuery(schema);
            // Call it
            instance.handle(request, response, next);

            expect(response.status).toHaveBeenCalledWith(400);
            expect(response.send).toHaveBeenCalledWith(expected);
            expect(next).not.toHaveBeenCalled();
        });

        it('should reject with various messages', () => {
            const schema = {
                type: 'object',
                properties: {
                    a: {
                        type: 'string',
                    },
                    b: {
                        type: 'string',
                    },
                },
                required: ['a', 'b'],
            };
            const request = getRequest({ query: {} });
            const response = getResponse();

            const expected = {
                message: 'Missing required field "a", Missing required field "b"',
                code: 'BAD_REQUEST',
                reason: 'Required fields are missing/malformed from request.',
            };
            const next = vi.fn();
            // Get instace
            const instance = new ValidateQuery(schema);
            // Call it
            instance.handle(request, response, next);

            expect(response.status).toHaveBeenCalledWith(400);
            expect(response.send).toHaveBeenCalledWith(expected);
            expect(next).not.toHaveBeenCalled();
        });

        it('should accept request', () => {
            const request = getRequest();
            const response = getResponse();
            const next = vi.fn();
            // Get instance
            const instance = new ValidateQuery({});
            // Call it
            instance.handle(request, response, next);

            expect(next).toHaveBeenCalled();
        });
    });
});
