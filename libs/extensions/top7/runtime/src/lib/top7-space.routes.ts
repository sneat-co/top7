import { Route } from '@angular/router';
import { SpaceComponentBaseParams } from '@sneat/space-components';
import { Top7SpaceMenuComponent } from './space-menu/top7-space-menu.component';
import { top7Routes } from './top7-routing';

export const top7SpaceRoutes: Route[] = [
  {
    path: '',
    providers: [SpaceComponentBaseParams],
    children: [
      {
        path: '',
        component: Top7SpaceMenuComponent,
        outlet: 'menu',
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'lists',
      },
      ...top7Routes,
    ],
  },
];
