import { Injectable, inject } from '@angular/core';
import {
  IContactRef,
  IContactsSelectorProps,
  IContactsSelectorService,
} from '@sneat/extension-contactus-contract';
import { ContactsSelectorService } from '@sneat/extension-contactus-ui';

@Injectable()
export class ContactSelectorAdapter implements IContactsSelectorService {
  private readonly selector = inject(ContactsSelectorService);

  async selectMultipleContacts(
    props: IContactsSelectorProps,
  ): Promise<readonly IContactRef[] | undefined> {
    const selected = await this.selector.selectMultipleContacts({
      componentProps: {
        space: props.space,
        contactType: props.contactType as 'person' | undefined,
        excludeContactIDs: props.excludeContactIDs,
        okButtonLabel: props.okButtonLabel,
      } as unknown as NonNullable<
        Parameters<
          ContactsSelectorService['selectMultipleContacts']
        >[0]['componentProps']
      >,
      title: props.title || 'Choose one person',
    });
    return selected?.map((contact) => ({
      id: contact.id,
      title: contact.brief?.title || contact.id,
      names: contact.brief?.names,
      roles: contact.brief?.roles,
    }));
  }
}
