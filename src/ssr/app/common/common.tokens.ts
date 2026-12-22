import { InjectionToken } from '@angular/core';

import { BiaApiClient } from '@package';

export const CommonTokens = {
    /** The same client other frontends use. See `provideAuthApi` and `provideServerAuthApi` */
    AUTH_API: new InjectionToken<BiaApiClient>('AUTH_API'),
} as const;
