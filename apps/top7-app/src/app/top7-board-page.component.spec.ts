import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { getStandardSneatProviders, provideAppInfo } from '@sneat/app';
import type { SneatApp } from '@sneat/core';
import { SneatUserService } from '@sneat/auth-core';
import { CONTACTS_SELECTOR } from '@sneat/extension-contactus-contract';
import { SpaceComponentBaseParams } from '@sneat/space-components';
import {
  Top7Board,
  Top7BoardPageComponent,
  Top7Service,
} from '@sneat/extension-top7';
import { BehaviorSubject, ReplaySubject, Subject, of } from 'rxjs';
import { ClassName } from '@sneat/ui';
import { SpaceService } from '@sneat/space-services';
import { top7AppEnvironmentConfig } from '../environments/environment';

interface Draft {
  seat: number;
  expectedNominationID: string | null;
  contactID: string;
  displayName: string;
  reason: string;
  relationship: string;
  tagsText: string;
}

interface BoardHarness {
  board: { (): Top7Board | undefined };
  draft: { (): Draft | undefined; set(value: Draft | undefined): void };
  error: { (): string | undefined };
  save(): Promise<void>;
  draftChanged(): void;
  onUserIdChanged(): void;
  resetVisibleState(): void;
}

describe('Top7BoardPageComponent state boundaries', () => {
  const emptyBoard: Top7Board = {
    slots: Array.from({ length: 7 }, (_, index) => ({ seat: index + 1 })),
    eligibility: { canNominate: true },
    boundSpaceID: 'space-1',
  };
  const user = {
    currentUserID: 'user-1',
    userState: new BehaviorSubject({ status: 'authenticated' }),
    userStateChanged: of({ status: 'authenticated' }),
  };
  let boardResponse: ReplaySubject<Top7Board>;
  let nominateResponse: Subject<void>;
  let api: {
    getBoard: ReturnType<typeof vi.fn>;
    nominate: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    sessionStorage.clear();
    user.currentUserID = 'user-1';
    boardResponse = new ReplaySubject<Top7Board>(1);
    nominateResponse = new Subject<void>();
    api = {
      getBoard: vi.fn(() => boardResponse),
      nominate: vi.fn(() => nominateResponse),
      remove: vi.fn(() => of(undefined)),
    };
    TestBed.configureTestingModule({
      imports: [Top7BoardPageComponent],
      providers: [
        ...getStandardSneatProviders(top7AppEnvironmentConfig),
        provideAppInfo({ appId: 'top7' as SneatApp, appTitle: 'MyTop7.team' }),
        provideRouter([
          {
            path: 'space/:spaceType/:spaceID/top7',
            component: Top7BoardPageComponent,
          },
        ]),
        { provide: SneatUserService, useValue: user },
        {
          provide: SpaceService,
          useValue: { watchSpace: () => of(undefined) },
        },
        SpaceComponentBaseParams,
        {
          provide: CONTACTS_SELECTOR,
          useValue: { selectMultipleContacts: vi.fn() },
        },
      ],
    }).overrideComponent(Top7BoardPageComponent, {
      set: {
        providers: [
          { provide: Top7Service, useValue: api },
          { provide: ClassName, useValue: 'Top7BoardPageComponentTest' },
        ],
      },
    });
  });

  async function create(): Promise<BoardHarness> {
    const router = await RouterTestingHarness.create(
      '/space/family/space-1/top7',
    );
    return router.routeDebugElement?.componentInstance as BoardHarness;
  }

  const draft = (): Draft => ({
    seat: 1,
    expectedNominationID: null,
    contactID: 'contact-1',
    displayName: 'Ada Lovelace',
    reason: 'A thoughtful collaborator.',
    relationship: 'Built a product together',
    tagsText: 'engineering',
  });

  it('keeps the visible board unchanged until save succeeds', async () => {
    const component = await create();
    boardResponse.next(emptyBoard);
    await vi.waitFor(() => expect(component.board()).toEqual(emptyBoard));
    component.draft.set(draft());
    const save = component.save();
    expect(component.board()).toEqual(emptyBoard);
    nominateResponse.next();
    nominateResponse.complete();
    await Promise.resolve();
    expect(api.getBoard).toHaveBeenCalledTimes(2);
    boardResponse.next(emptyBoard);
    await save;
  });

  it('retains the draft when the server rejects a save', async () => {
    const component = await create();
    boardResponse.next(emptyBoard);
    const value = draft();
    component.draft.set(value);
    nominateResponse.error(new Error('offline'));
    await component.save();
    expect(component.draft()).toEqual(value);
    expect(component.error()).toContain('draft is still here');
  });

  it('isolates stored drafts by authenticated account', async () => {
    const component = await create();
    component.draft.set(draft());
    component.draftChanged();
    expect(sessionStorage.getItem('top7:draft:user-1:space-1:1')).toContain(
      'Ada Lovelace',
    );
    user.currentUserID = 'user-2';
    component.onUserIdChanged();
    expect(component.draft()).toBeUndefined();
    expect(sessionStorage.getItem('top7:draft:user-2:space-1:1')).toBeNull();
  });

  it('ignores a board response after the identity context changes', async () => {
    const nextIdentityResponse = new Subject<Top7Board>();
    api.getBoard
      .mockReturnValueOnce(boardResponse)
      .mockReturnValue(nextIdentityResponse);
    const component = await create();
    user.currentUserID = 'user-2';
    component.onUserIdChanged();
    boardResponse.next(emptyBoard);
    expect(component.board()).toBeUndefined();
  });
});
