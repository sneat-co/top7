import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon } from '@ionic/angular/ion-icon';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonListHeader } from '@ionic/angular/ion-list-header';
import { SpacePageBaseComponent } from '@sneat/space-components';

@Component({
  selector: 'top7-space-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IonIcon, IonItem, IonLabel, IonList, IonListHeader],
  template: `
    <ion-list>
      <ion-list-header>MyTop7.team</ion-list-header>
      <ion-item [routerLink]="['./top7']" routerDirection="root">
        <ion-icon name="people-outline" slot="start" />
        <ion-label>My Top 7</ion-label>
      </ion-item>
    </ion-list>
  `,
})
export class Top7SpaceMenuComponent extends SpacePageBaseComponent {}
