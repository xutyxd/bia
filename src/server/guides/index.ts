import { ContainerModule } from 'inversify';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { IGuidesController } from './interfaces/guides.controller.interface';

import { GuidesTokens } from './guides.tokens';

import { GuidesController } from './controllers/guides.controller';

/** Next to the server in the build (`guides:build`); with `npm start`, the ones of the repository */
const built = join(import.meta.dirname, '../guides');
const folder = existsSync(built) ? built : join(process.cwd(), 'docs/guides');

const guidesModule = new ContainerModule(({ bind }) => {
    bind<string>(GuidesTokens.Folder).toConstantValue(folder);
    bind<IGuidesController>(GuidesTokens.IGuidesController).to(GuidesController);
});

export { guidesModule, GuidesTokens, IGuidesController };
