import { bootstrapApplication, BootstrapContext } from '@angular/platform-browser';
import { mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes, RenderMode } from '@angular/ssr';
import { AppComponent } from './app.component';
import { config } from './config';
const bootstrap = (context: BootstrapContext) =>
  bootstrapApplication(
    AppComponent,
    mergeApplicationConfig(config, {
      providers: [
        provideServerRendering(withRoutes([{ path: '**', renderMode: RenderMode.Server }])),
      ],
    }),
    context,
  );
export default bootstrap;
