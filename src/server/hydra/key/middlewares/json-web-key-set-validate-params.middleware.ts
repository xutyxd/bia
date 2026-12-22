import { ValidateParams } from '../../../crosscutting/common/middlewares';

import { setParams } from '../schemas';

export class JsonWebKeySetValidateParams extends ValidateParams {
    constructor() {
        super(setParams);
    }
}
