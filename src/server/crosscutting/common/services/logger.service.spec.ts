import { requestContext } from '../functions/request-context.function';

import { LoggerService } from './logger.service';

describe('LoggerService', () => {
    const write = vi.spyOn(process.stdout, 'write');
    const getLogger = (overrides = {}) => new LoggerService({ logLevel: 'info', logFormat: 'json', ...overrides });
    const written = () => write.mock.calls.map(([line]) => String(line));

    beforeEach(() => {
        write.mockClear().mockReturnValue(true);
    });

    afterAll(() => {
        write.mockRestore();
    });

    it.each(['info', 'warn', 'error'] as const)('should write one line of JSON with the level %s', (level) => {
        getLogger({ appVersion: '1.2.3' })[level]('Something\nhappened', { port: 4000 });

        const [line] = written();

        expect(line.indexOf('\n')).toBe(line.length - 1);
        expect(JSON.parse(line)).toStrictEqual({
            time: expect.stringMatching(/^\d{4}-\d\d-\d\dT.+Z$/),
            level,
            msg: 'Something\nhappened',
            log_type: 'app',
            service: 'bia',
            version: '1.2.3',
            port: 4000,
        });
    });

    it('should not let a field replace the ones of the line', () => {
        getLogger().audit('Real', { msg: 'Fake', level: 'error', log_type: 'app' });

        expect(JSON.parse(written()[0])).toMatchObject({ msg: 'Real', level: 'info', log_type: 'audit' });
    });

    it('should say which request it belongs to', () => {
        requestContext.run({ requestId: 'abc' }, () => getLogger().info('Hello'));

        expect(JSON.parse(written()[0])).toMatchObject({ request_id: 'abc' });
    });

    it('should write the error with its cause', () => {
        const error = new TypeError('fetch failed', { cause: new Error('connect ECONNREFUSED') });

        getLogger().error('Request failed', { error });

        expect(JSON.parse(written()[0])).toMatchObject({
            error_name: 'TypeError',
            error_message: 'fetch failed',
            error_cause: 'connect ECONNREFUSED',
            error_stack: expect.stringContaining('logger.service.spec'),
        });
    });

    it('should only hide what is less important than the level, never the audit', () => {
        const logger = getLogger({ logLevel: 'error' });

        logger.info('info');
        logger.warn('warn');
        logger.error('error');
        logger.audit('audit', {});

        expect(written().map((line) => JSON.parse(line).msg)).toStrictEqual(['error', 'audit']);
    });

    it('should hide nothing with a level that does not exist', () => {
        getLogger({ logLevel: 'verbose' }).info('info');

        expect(written()).toHaveLength(1);
    });

    it('should write text for a terminal', () => {
        const logger = getLogger({ logFormat: 'text' });

        logger.warn('Careful', { port: 1, nothing: undefined });
        logger.error('Broken', { error: new Error('No') });

        expect(written()[0]).toMatch(/Z WARN Careful port=1\n$/);
        expect(written()[1]).toMatch(/ERROR Broken error_name="Error" error_message="No"\nError: No\n +at /);
    });
});
