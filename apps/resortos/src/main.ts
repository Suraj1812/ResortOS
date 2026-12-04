import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { config } from './config';
bootstrapApplication(AppComponent, config).catch(console.error);
