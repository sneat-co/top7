// Main entry point for top7.app
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import {
  getStandardSneatProviders,
  provideAppInfo,
  provideRolesByType,
} from '@sneat/app';
import type { SneatApp } from '@sneat/core';
import { ClassName } from '@sneat/ui';
import { authRoutes } from '@sneat/auth-ui';
import { provideContactus } from '@sneat/extension-contactus';
import { CONTACTS_SELECTOR } from '@sneat/extension-contactus-contract';
import { ContactsSelectorService } from '@sneat/extension-contactus-ui';
import { App } from './app/app';
import { appRoutes } from './app/app.routes';
import { ContactSelectorAdapter } from './app/contact-selector.adapter';
import { top7AppEnvironmentConfig } from './environments/environment';
import { registerIonicons } from './register-ionicons';

bootstrapApplication(App, {
  providers: [
    ...getStandardSneatProviders(top7AppEnvironmentConfig),
    ...provideContactus(),
    ContactsSelectorService,
    ContactSelectorAdapter,
    { provide: CONTACTS_SELECTOR, useExisting: ContactSelectorAdapter },
    { provide: ClassName, useValue: 'Top7App' },
    // `as SneatApp`: the template's placeholder appId isn't in @sneat/core's
    // SneatApp union yet. Remove the cast once @sneat/core allows any string
    // (or once the renamed app's id is registered).
    provideAppInfo({ appId: 'top7' as SneatApp, appTitle: 'MyTop7.team' }),
    provideRouter([...appRoutes, ...authRoutes]),
    provideRolesByType(undefined),
  ],
}).catch((err) => console.error(err));

registerIonicons();
