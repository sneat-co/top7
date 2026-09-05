import { HttpParams } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { SneatApiService } from '@sneat/api';
import { of } from 'rxjs';
import { Top7Service } from './top7.service';

describe('Top7Service', () => {
  const get = vi.fn((path: string, params: HttpParams) => {
    void path;
    void params;
    return of({ slots: [], eligibility: { canNominate: false } });
  });
  const post = vi.fn((path: string, body: unknown) => {
    void path;
    void body;
    return of(undefined);
  });
  let service: Top7Service;

  beforeEach(() => {
    get.mockClear();
    post.mockClear();
    TestBed.configureTestingModule({
      providers: [
        Top7Service,
        { provide: SneatApiService, useValue: { get, post } },
      ],
    });
    service = TestBed.inject(Top7Service);
  });

  it('loads the board through the authenticated HTTPS API', () => {
    service.getBoard('space-1').subscribe();
    expect(get).toHaveBeenCalledOnce();
    expect(get.mock.calls[0]?.[0]).toBe('api4top7/board');
    expect((get.mock.calls[0]?.[1] as HttpParams).get('spaceID')).toBe(
      'space-1',
    );
  });

  it('sends optimistic seat identity for nominate and remove', () => {
    service
      .nominate({
        spaceID: 'space-1',
        seat: 3,
        expectedNominationID: 'old-id',
        contactID: 'contact-1',
        displayName: 'Ada Lovelace',
        reason: 'A thoughtful collaborator.',
        relationship: 'Built a product together',
        tags: ['engineering'],
      })
      .subscribe();
    service
      .remove({ spaceID: 'space-1', seat: 3, expectedNominationID: 'new-id' })
      .subscribe();

    expect(post.mock.calls[0]?.[0]).toBe('api4top7/nominate');
    expect(post.mock.calls[0]?.[1]).toMatchObject({
      seat: 3,
      expectedNominationID: 'old-id',
    });
    expect(post.mock.calls[1]).toEqual([
      'api4top7/remove',
      { spaceID: 'space-1', seat: 3, expectedNominationID: 'new-id' },
    ]);
  });
});
