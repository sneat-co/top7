import { Route } from '@angular/router';
import { SpaceComponentBaseParams } from '@sneat/space-components';
import { SpaceService } from '@sneat/space-services';
import { Top7SpaceMenuComponent } from './space-menu/top7-space-menu.component';

export const top7SpaceRoutes: Route[] = [
  {
    path: '',
    providers: [SpaceComponentBaseParams, SpaceService],
    children: [
      {
        path: '',
        component: Top7SpaceMenuComponent,
        outlet: 'menu',
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'top7',
      },
      {
        path: 'top7',
        title: 'My Top 7',
        loadComponent: () =>
          import('./top7-board/top7-board-page.component').then(
            (m) => m.Top7BoardPageComponent,
          ),
      },
    ],
  },
];
