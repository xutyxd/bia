import { ErrorObject } from 'ajv';

import { BadRequestHTTPResponse } from './bad-request-http-response.class';

describe('BadRequestHTTPResponse', () => {
    describe('BadRequestHTTPResponse instance', () => {
        it('should instance', () => {
            const instance = new BadRequestHTTPResponse();

            expect(instance).toBeInstanceOf(BadRequestHTTPResponse);
        });

        it('should use default message when no errors provided', () => {
            const instance = new BadRequestHTTPResponse();

            expect(instance.data.message).toBe('Param missing or malformed');
            expect(instance.code).toBe(400);
        });
    });

    describe('BadRequestHTTPResponse formatError', () => {
        it('should format "type" error', () => {
            const errors: ErrorObject[] = [
                {
                    keyword: 'type',
                    instancePath: '/age',
                    schemaPath: '#/properties/age/type',
                    params: {
                        type: 'number',
                    },
                    message: 'must be number',
                },
            ];

            const instance = new BadRequestHTTPResponse(errors);

            expect(instance.data.message).toBe('"age" must be a number');
        });

        it('should format "required" error', () => {
            const errors: ErrorObject[] = [
                {
                    keyword: 'required',
                    instancePath: '',
                    schemaPath: '#/required',
                    params: {
                        missingProperty: 'email',
                    },
                    message: "must have required property 'email'",
                },
            ];

            const instance = new BadRequestHTTPResponse(errors);

            expect(instance.data.message).toBe('Missing required field "email"');
        });

        it('should format "additionalProperties" error', () => {
            const errors: ErrorObject[] = [
                {
                    keyword: 'additionalProperties',
                    instancePath: '',
                    schemaPath: '#/additionalProperties',
                    params: {
                        additionalProperty: 'unknown',
                    },
                    message: 'must NOT have additional properties',
                },
            ];

            const instance = new BadRequestHTTPResponse(errors);

            expect(instance.data.message).toBe('Unknown field "unknown"');
        });

        it('should format "minLength" error', () => {
            const errors: ErrorObject[] = [
                {
                    keyword: 'minLength',
                    instancePath: '/password',
                    schemaPath: '#/properties/password/minLength',
                    params: {
                        limit: 8,
                    },
                    message: 'must NOT have fewer than 8 characters',
                },
            ];

            const instance = new BadRequestHTTPResponse(errors);

            expect(instance.data.message).toBe('"password" must contain at least 8 characters');
        });

        it('should format "maxLength" error', () => {
            const errors: ErrorObject[] = [
                {
                    keyword: 'maxLength',
                    instancePath: '/username',
                    schemaPath: '#/properties/username/maxLength',
                    params: {
                        limit: 20,
                    },
                    message: 'must NOT have more than 20 characters',
                },
            ];

            const instance = new BadRequestHTTPResponse(errors);

            expect(instance.data.message).toBe('"username" must contain at most 20 characters');
        });

        it('should format "maxLength" error', () => {
            const errors: ErrorObject[] = [
                {
                    keyword: 'maxLength',
                    instancePath: '/username',
                    schemaPath: '#/properties/username/maxLength',
                    params: {
                        limit: 20,
                    },
                    message: 'must NOT have more than 20 characters',
                },
            ];

            const instance = new BadRequestHTTPResponse(errors);

            expect(instance.data.message).toBe('"username" must contain at most 20 characters');
        });

        it('should format "pattern" error', () => {
            const errors: ErrorObject[] = [
                {
                    keyword: 'pattern',
                    instancePath: '/email',
                    schemaPath: '#/properties/email/pattern',
                    params: {
                        pattern: '^[^@]+@[^@]+$',
                    },
                    message: 'must NOT have more than 20 characters',
                },
            ];

            const instance = new BadRequestHTTPResponse(errors);

            expect(instance.data.message).toBe('"email" must match pattern ^[^@]+@[^@]+$');
        });

        it('should format "unknown" error', () => {
            const errors: ErrorObject[] = [
                {
                    keyword: 'unknown',
                    instancePath: '/field',
                    schemaPath: '#/properties/email/unknown',
                    params: {},
                    message: 'unkwnown error',
                },
            ];

            const instance = new BadRequestHTTPResponse(errors);

            expect(instance.data.message).toBe('"field" unkwnown error');
        });

        it('should format 2 or more errors', () => {
            const errors: ErrorObject[] = [
                {
                    keyword: 'pattern',
                    instancePath: '/email',
                    schemaPath: '#/properties/email/pattern',
                    params: {
                        pattern: '^[^@]+@[^@]+$',
                    },
                    message: 'must NOT have more than 20 characters',
                },
                {
                    keyword: 'unknown',
                    instancePath: '/field',
                    schemaPath: '#/properties/email/unknown',
                    params: {},
                    message: 'unkwnown error',
                },
            ];

            const instance = new BadRequestHTTPResponse(errors);

            expect(instance.data.message).toBe('"email" must match pattern ^[^@]+@[^@]+$, "field" unkwnown error');
        });
    });
});
