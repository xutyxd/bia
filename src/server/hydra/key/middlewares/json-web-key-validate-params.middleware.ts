import { ValidateParams } from '../../../crosscutting/common/middlewares';

import { keyParams } from '../schemas';

export class JsonWebKeyValidateParams extends ValidateParams {
    constructor() {
        super(keyParams);
    }
}
