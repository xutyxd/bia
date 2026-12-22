import { BootstrapContext, bootstrapApplication } from '@angular/platform-browser';
import { App } from '../ssr/app/app';
import { config } from '../ssr/app/app.config.server';

const bootstrap = (context: BootstrapContext) => bootstrapApplication(App, config, context);

export default bootstrap;
