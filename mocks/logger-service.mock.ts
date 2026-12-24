import { vi } from 'vitest';

import { ILoggerService } from '../src/server/crosscutting/common';

export function getLoggerService(): ILoggerService {
    return { info: vi.fn(), warn: vi.fn(), error: vi.fn(), audit: vi.fn() };
}
