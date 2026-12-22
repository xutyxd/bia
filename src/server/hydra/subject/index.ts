import { ContainerModule } from 'inversify';

import { ISubjectController, ISubjectService } from './interfaces';

import { SubjectTokens } from './subject.tokens';

import { SubjectController } from './controllers/subject.controller';
import { SubjectService } from './services/subject.service';

const subjectModule = new ContainerModule(({ bind }) => {
    bind<ISubjectService>(SubjectTokens.ISubjectService).to(SubjectService);
    bind<ISubjectController>(SubjectTokens.ISubjectController).to(SubjectController);
});

export { ISubjectController, subjectModule, SubjectTokens };
