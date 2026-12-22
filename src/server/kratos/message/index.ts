import { ContainerModule } from 'inversify';

import { IMessagesController, IMessageService } from './interfaces';

import { MessageTokens } from './message.tokens';

import { MessagesController } from './controllers/messages.controller';
import { MessageService } from './services/message.service';

const messageModule = new ContainerModule(({ bind }) => {
    bind<IMessageService>(MessageTokens.IMessageService).to(MessageService);
    bind<IMessagesController>(MessageTokens.IMessagesController).to(MessagesController);
});

export { IMessagesController, messageModule, MessageTokens };
