import { toDevice } from './to-device.function';

const WEBKIT = 'AppleWebKit/537.36 (KHTML, like Gecko)';

describe('toDevice', () => {
    it.each([[undefined], ['curl/8.0']])('should not guess with %s', (userAgent) => {
        expect(toDevice(userAgent)).toStrictEqual({ browser: undefined, system: undefined, mobile: false });
    });

    it.each([
        [`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${WEBKIT} Chrome/140.0 Safari/537.36 Edg/140.0`, 'Edge', 'Windows'],
        [`Mozilla/5.0 (X11; Linux x86_64) ${WEBKIT} Chrome/140.0 Safari/537.36 OPR/120.0`, 'Opera', 'Linux'],
        [`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${WEBKIT} Chrome/140.0 Safari/537.36`, 'Chrome', 'macOS'],
        ['Mozilla/5.0 (Windows NT 10.0; rv:145.0) Gecko/20100101 Firefox/145.0', 'Firefox', 'Windows'],
    ])('should recognize %s', (userAgent, browser, system) => {
        expect(toDevice(userAgent)).toStrictEqual({ browser, system, mobile: false });
    });

    it.each([
        [
            'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1 Version/19.0 Mobile/1 Safari/604.1',
            'Safari',
            'iPhone',
        ],
        [`Mozilla/5.0 (Linux; Android 16; Pixel 9) ${WEBKIT} Chrome/140.0 Mobile Safari/537.36`, 'Chrome', 'Android'],
    ])('should recognize the mobile %s', (userAgent, browser, system) => {
        expect(toDevice(userAgent)).toStrictEqual({ browser, system, mobile: true });
    });
});
