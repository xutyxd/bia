import { ContainerModule } from 'inversify';

import { IJsonWebKeysController, IJsonWebKeyService } from './interfaces';

import { KeyTokens } from './key.tokens';

import { JsonWebKeysController } from './controllers/json-web-keys.controller';
import { JsonWebKeyService } from './services/json-web-key.service';

const keyModule = new ContainerModule(({ bind }) => {
    bind<IJsonWebKeyService>(KeyTokens.IJsonWebKeyService).to(JsonWebKeyService);
    bind<IJsonWebKeysController>(KeyTokens.IJsonWebKeysController).to(JsonWebKeysController);
});

export { IJsonWebKeysController, keyModule, KeyTokens };
