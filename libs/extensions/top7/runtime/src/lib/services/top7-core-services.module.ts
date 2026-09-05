import { NgModule } from '@angular/core';
import {
  ITop7AppStateService,
  Top7AppStateService,
} from './top7-app-state.service';

// Provides the template UI-state service. The concrete ListService is no longer
// provided here — it is bound to the TOP7_SERVICE contract token by
// provideTop7() at app bootstrap (the app is the composition root).
@NgModule({
  providers: [
    {
      provide: ITop7AppStateService,
      useClass: Top7AppStateService,
    },
  ],
})
export class Top7CoreServicesModule {}
