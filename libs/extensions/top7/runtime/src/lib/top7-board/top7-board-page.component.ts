import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonBackButton } from '@ionic/angular/ion-back-button';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonCard } from '@ionic/angular/ion-card';
import { IonCardContent } from '@ionic/angular/ion-card-content';
import { IonCardHeader } from '@ionic/angular/ion-card-header';
import { IonCardSubtitle } from '@ionic/angular/ion-card-subtitle';
import { IonCardTitle } from '@ionic/angular/ion-card-title';
import { IonChip } from '@ionic/angular/ion-chip';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonIcon } from '@ionic/angular/ion-icon';
import { IonInput } from '@ionic/angular/ion-input';
import { IonItem } from '@ionic/angular/ion-item';
import { IonList } from '@ionic/angular/ion-list';
import { IonNote } from '@ionic/angular/ion-note';
import { IonSpinner } from '@ionic/angular/ion-spinner';
import { IonText } from '@ionic/angular/ion-text';
import { IonTextarea } from '@ionic/angular/ion-textarea';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { PhoneVerificationComponent } from '@sneat/auth-ui';
import { AnalyticsService, IAnalyticsService } from '@sneat/core';
import {
  CONTACTS_SELECTOR,
  IContactRef,
} from '@sneat/extension-contactus-contract';
import { SpacePageBaseComponent } from '@sneat/space-components';
import { ClassName } from '@sneat/ui';
import { firstValueFrom } from 'rxjs';
import { Top7Board, Top7Nomination, Top7Slot } from '../top7.models';
import { Top7Service } from '../top7.service';

interface NominationDraft {
  readonly seat: number;
  readonly expectedNominationID: string | null;
  contactID: string;
  displayName: string;
  reason: string;
  relationship: string;
  tagsText: string;
}

@Component({
  selector: 'top7-board-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonChip,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonList,
    IonNote,
    IonSpinner,
    IonText,
    IonTextarea,
    IonTitle,
    IonToolbar,
    PhoneVerificationComponent,
  ],
  providers: [
    Top7Service,
    { provide: ClassName, useValue: 'Top7BoardPageComponent' },
  ],
  templateUrl: './top7-board-page.component.html',
  styleUrl: './top7-board-page.component.scss',
})
export class Top7BoardPageComponent extends SpacePageBaseComponent {
  private readonly top7 = inject(Top7Service);
  private readonly contactsSelector = inject(CONTACTS_SELECTOR);
  private readonly analytics = inject<IAnalyticsService>(AnalyticsService);

  protected readonly board = signal<Top7Board | undefined>(undefined);
  protected readonly loading = signal(true);
  protected readonly refreshing = signal(false);
  protected readonly saving = signal(false);
  protected readonly picking = signal(false);
  protected readonly removingSeat = signal<number | undefined>(undefined);
  protected readonly error = signal<string | undefined>(undefined);
  protected readonly conflict = signal(false);
  protected readonly showPhoneVerification = signal(false);
  protected readonly draft = signal<NominationDraft | undefined>(undefined);
  protected readonly occupiedCount = computed(
    () => this.board()?.slots.filter((slot) => !!slot.nomination).length ?? 0,
  );
  protected readonly isBoundSpace = computed(() => {
    const boundSpaceID = this.board()?.boundSpaceID;
    return !boundSpaceID || boundSpaceID === this.$spaceID();
  });
  private generation = 0;
  private boardRequestSequence = 0;

  protected override onSpaceIdChanged(): void {
    if (!this.board) {
      queueMicrotask(() => this.activateCurrentContext());
      return;
    }
    this.activateCurrentContext();
  }

  protected override onUserIdChanged(): void {
    super.onUserIdChanged();
    if (!this.board) {
      queueMicrotask(() => this.activateCurrentContext());
      return;
    }
    this.activateCurrentContext();
  }

  private activateCurrentContext(): void {
    this.resetVisibleState();
    const spaceID = this.$spaceID();
    if (spaceID && this.currentUserId) void this.loadBoard(spaceID);
  }

  protected async retry(): Promise<void> {
    const spaceID = this.$spaceID();
    if (spaceID) await this.loadBoard(spaceID);
  }

  protected startPhoneVerification(): void {
    this.analytics.logEvent('phone_verification_start');
    this.showPhoneVerification.set(true);
  }

  protected eligibilityMessage(eligibility: Top7Board['eligibility']): string {
    switch (eligibility.reason) {
      case 'phone_verification_required':
        return 'Verify your phone number before creating a nomination.';
      case 'paid_membership_required':
        return 'An active €7/year membership is required. Membership checkout is coming soon.';
      default:
        return 'The server could not confirm your nomination eligibility.';
    }
  }

  protected async editSeat(slot: Top7Slot): Promise<void> {
    if (this.saving() || this.picking() || this.removingSeat() !== undefined)
      return;
    const current = slot.nomination;
    const restored = this.restoreDraft(slot.seat, current?.id ?? null);
    if (restored) {
      this.draft.set(restored);
      return;
    }
    const context = this.contextKey();
    this.analytics.logEvent(current ? 'seat_replace_start' : 'seat_add_start', {
      seat: slot.seat,
    });
    this.picking.set(true);
    try {
      const picked = await this.contactsSelector.selectMultipleContacts({
        space: this.$space(),
        contactType: 'person',
        excludeContactIDs: this.board()?.slots.flatMap((item) =>
          item.nomination && item.seat !== slot.seat
            ? [item.nomination.contactID]
            : [],
        ),
        title: current
          ? `Choose one replacement for seat ${slot.seat}`
          : `Choose one person for seat ${slot.seat}`,
        okButtonLabel: 'Choose',
      });
      if (context !== this.contextKey()) return;
      if (picked && picked.length > 1) {
        this.error.set(
          'Choose exactly one person for this seat, then try again.',
        );
        return;
      }
      const contact = picked?.[0];
      if (contact) {
        this.analytics.logEvent('contact_selected', { seat: slot.seat });
        this.setDraft(slot.seat, current, contact);
      }
    } catch {
      if (context === this.contextKey()) {
        this.error.set('We could not open your contacts. Please try again.');
      }
    } finally {
      if (context === this.contextKey()) this.picking.set(false);
    }
  }

  protected cancelEdit(): void {
    if (this.saving()) return;
    const draft = this.draft();
    if (draft) this.clearStoredDraft(draft.seat);
    this.draft.set(undefined);
    this.error.set(undefined);
    this.conflict.set(false);
    this.showPhoneVerification.set(false);
  }

  protected restartAfterConflict(): void {
    const draft = this.draft();
    if (draft) this.clearStoredDraft(draft.seat);
    this.draft.set(undefined);
    this.conflict.set(false);
    this.error.set(undefined);
  }

  protected draftChanged(): void {
    const draft = this.draft();
    if (draft) this.storeDraft(draft);
  }

  protected async save(): Promise<void> {
    const draft = this.draft();
    const spaceID = this.$spaceID();
    if (
      !draft ||
      !spaceID ||
      this.saving() ||
      this.removingSeat() !== undefined ||
      this.conflict()
    )
      return;
    if (!draft.reason.trim() || draft.reason.trim().length < 12) {
      this.error.set(
        'Tell them why they earned this seat in at least 12 characters.',
      );
      return;
    }
    this.error.set(undefined);
    this.saving.set(true);
    this.storeDraft(draft);
    const context = this.contextKey();
    try {
      await firstValueFrom(
        this.top7.nominate({
          spaceID,
          seat: draft.seat,
          expectedNominationID: draft.expectedNominationID,
          contactID: draft.contactID,
          displayName: draft.displayName.trim(),
          reason: draft.reason.trim(),
          relationship: draft.relationship.trim() || undefined,
          tags: draft.tagsText
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
        }),
      );
      if (context !== this.contextKey()) return;
      this.analytics.logEvent(
        draft.expectedNominationID ? 'seat_replaced' : 'nomination_created',
        { seat: draft.seat },
      );
      this.clearStoredDraft(draft.seat);
      this.draft.set(undefined);
      await this.loadBoard(spaceID, true);
    } catch (error) {
      if (context === this.contextKey())
        this.error.set(this.mutationError(error));
    } finally {
      if (context === this.contextKey()) this.saving.set(false);
    }
  }

  protected async remove(slot: Top7Slot): Promise<void> {
    const spaceID = this.board()?.boundSpaceID || this.$spaceID();
    const nominationID = slot.nomination?.id;
    if (
      !spaceID ||
      !nominationID ||
      this.saving() ||
      this.removingSeat() !== undefined
    )
      return;
    this.error.set(undefined);
    this.removingSeat.set(slot.seat);
    const context = this.contextKey();
    try {
      await firstValueFrom(
        this.top7.remove({
          spaceID,
          seat: slot.seat,
          expectedNominationID: nominationID,
        }),
      );
      if (context !== this.contextKey()) return;
      this.clearStoredDraft(slot.seat);
      if (this.draft()?.seat === slot.seat) this.draft.set(undefined);
      await this.loadBoard(spaceID, true);
    } catch (error) {
      if (context === this.contextKey())
        this.error.set(this.mutationError(error));
    } finally {
      if (context === this.contextKey()) this.removingSeat.set(undefined);
    }
  }

  private async loadBoard(spaceID: string, refresh = false): Promise<void> {
    const context = this.contextKey();
    const requestSequence = ++this.boardRequestSequence;
    if (refresh) {
      this.refreshing.set(true);
    } else {
      this.loading.set(true);
    }
    this.error.set(undefined);
    try {
      const response = await firstValueFrom(this.top7.getBoard(spaceID));
      if (
        context !== this.contextKey() ||
        requestSequence !== this.boardRequestSequence
      )
        return;
      const bySeat = new Map(response.slots.map((slot) => [slot.seat, slot]));
      this.board.set({
        ...response,
        slots: Array.from(
          { length: 7 },
          (_, index) => bySeat.get(index + 1) ?? { seat: index + 1 },
        ),
      });
    } catch (error) {
      if (
        context === this.contextKey() &&
        requestSequence === this.boardRequestSequence
      )
        this.error.set(this.loadError(error));
    } finally {
      if (
        context === this.contextKey() &&
        requestSequence === this.boardRequestSequence
      ) {
        this.loading.set(false);
        this.refreshing.set(false);
      }
    }
  }

  private setDraft(
    seat: number,
    current: Top7Nomination | undefined,
    contact: IContactRef,
  ): void {
    const retained = current?.contactID === contact.id ? current : undefined;
    const draft: NominationDraft = {
      seat,
      expectedNominationID: current?.id ?? null,
      contactID: contact.id,
      displayName: contact.title,
      reason: retained?.reason ?? '',
      relationship: retained?.relationship ?? '',
      tagsText: retained?.tags?.join(', ') ?? '',
    };
    this.draft.set(draft);
    this.storeDraft(draft);
    this.error.set(undefined);
  }

  private storageKey(seat: number): string {
    return `top7:draft:${this.currentUserId ?? 'signed-out'}:${this.$spaceID() ?? 'unknown'}:${seat}`;
  }

  private storeDraft(draft: NominationDraft): void {
    try {
      sessionStorage.setItem(
        this.storageKey(draft.seat),
        JSON.stringify(draft),
      );
    } catch {
      // The in-memory draft remains usable when storage is unavailable.
    }
  }

  private restoreDraft(
    seat: number,
    expectedNominationID: string | null,
  ): NominationDraft | undefined {
    try {
      const stored = sessionStorage.getItem(this.storageKey(seat));
      if (!stored) return undefined;
      const draft = JSON.parse(stored) as NominationDraft;
      return draft.expectedNominationID === expectedNominationID
        ? draft
        : undefined;
    } catch {
      return undefined;
    }
  }

  private clearStoredDraft(seat: number): void {
    try {
      sessionStorage.removeItem(this.storageKey(seat));
    } catch {
      // No recovery is needed when storage is unavailable.
    }
  }

  private loadError(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'You do not have access to this Space.';
    }
    return 'We could not load your Top 7. Check your connection and try again.';
  }

  private mutationError(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 409) {
      this.conflict.set(true);
      void this.retry();
      return 'This seat changed elsewhere. We refreshed the board. Discard this stale draft, then choose the seat again.';
    }
    if (error instanceof HttpErrorResponse && error.status === 401) {
      return 'Your sign-in expired. Your draft is saved; sign in again and return to this seat.';
    }
    if (error instanceof HttpErrorResponse && error.status === 403) {
      void this.retry();
      return 'The server could not confirm eligibility. Your draft is saved.';
    }
    return 'Your change was not saved. Your draft is still here; try again.';
  }

  private contextKey(): string {
    return `${this.currentUserId ?? 'signed-out'}:${this.$spaceID() ?? 'unknown'}:${this.generation}`;
  }

  private resetVisibleState(): void {
    this.generation += 1;
    this.board.set(undefined);
    this.draft.set(undefined);
    this.error.set(undefined);
    this.conflict.set(false);
    this.showPhoneVerification.set(false);
    this.loading.set(true);
    this.refreshing.set(false);
    this.saving.set(false);
    this.picking.set(false);
    this.removingSeat.set(undefined);
  }
}
