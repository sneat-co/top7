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
    const selected = await this.selector.selectSingleInModal({
      componentProps: {
        space: props.space,
        contactType: props.contactType as 'person' | undefined,
        excludeContacts: props.excludeContactIDs?.map((id) => ({
          id,
          space: props.space,
        })),
        okButtonLabel: props.okButtonLabel,
      },
      title: props.title || 'Choose one person',
    });
    if (!selected) return undefined;
    return [
      {
        id: selected.id,
        title: selected.brief?.title || selected.id,
        names: selected.brief?.names,
        roles: selected.brief?.roles,
      },
    ];
  }
}
