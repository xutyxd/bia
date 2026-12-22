import { IDevice } from '../interfaces/device.interface';

/** Order matters: most browsers also say they are Chrome or Safari */
const BROWSERS: [string, RegExp][] = [
    ['Edge', /Edg(e|A|iOS)?\//],
    ['Opera', /OPR\//],
    ['Samsung Internet', /SamsungBrowser\//],
    ['Firefox', /(Firefox|FxiOS)\//],
    ['Chrome', /(Chrome|CriOS)\//],
    ['Safari', /Safari\//],
];

const SYSTEMS: [string, RegExp][] = [
    ['iPhone', /iPhone/],
    ['iPad', /iPad/],
    ['Android', /Android/],
    ['Windows', /Windows/],
    ['macOS', /Mac OS X/],
    ['ChromeOS', /CrOS/],
    ['Linux', /Linux/],
];

const find = (names: [string, RegExp][], userAgent: string) =>
    names.find(([, pattern]) => pattern.test(userAgent))?.[0];

/** What a person understands of a user agent */
export function toDevice(userAgent = ''): IDevice {
    const system = find(SYSTEMS, userAgent);

    return {
        browser: find(BROWSERS, userAgent),
        system,
        mobile: ['iPhone', 'iPad', 'Android'].includes(system ?? ''),
    };
}
