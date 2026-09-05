import { Injectable, inject } from '@angular/core';
import {
  IListBrief,
  IListDbo,
  ITop7Service,
  TOP7_SERVICE,
} from '@sneat/extension-top7-contract';
import { SpaceComponentBaseParams } from '@sneat/space-components';
import { ModuleSpaceItemService } from '@sneat/space-services';

// The template service obtained via the contract token. BaseListPage passes it to
// the SpaceItemPageBaseComponent super constructor, which expects a concrete
// ModuleSpaceItemService<IListBrief, IListDbo>; the bound implementation extends
// exactly that, so the injected value is typed as the intersection.
export type Top7ServiceWithSpaceItem = ITop7Service &
  ModuleSpaceItemService<IListBrief, IListDbo>;

@Injectable()
export class Top7ComponentBaseParams {
  readonly spaceParams = inject(SpaceComponentBaseParams);
  readonly listService = inject<Top7ServiceWithSpaceItem>(TOP7_SERVICE);
}
