import { HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { SneatApiService } from '@sneat/api';
import { Observable } from 'rxjs';
import {
  Top7Board,
  Top7NominateRequest,
  Top7RemoveRequest,
} from './top7.models';

@Injectable()
export class Top7Service {
  private readonly api = inject(SneatApiService);

  getBoard(spaceID: string): Observable<Top7Board> {
    return this.api.get(
      'api4top7/board',
      new HttpParams().set('spaceID', spaceID),
    );
  }

  nominate(request: Top7NominateRequest): Observable<void> {
    return this.api.post('api4top7/nominate', request);
  }

  remove(request: Top7RemoveRequest): Observable<void> {
    return this.api.post('api4top7/remove', request);
  }
}
