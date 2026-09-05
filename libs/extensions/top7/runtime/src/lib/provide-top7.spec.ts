import { TOP7_SERVICE } from '@sneat/extension-top7-contract';
import { ListService } from './services';
import { provideTop7 } from './provide-top7';

describe('provideTop7', () => {
  it('provides ListService and binds it to TOP7_SERVICE', () => {
    const providers = provideTop7();
    expect(providers).toContain(ListService);
    expect(providers).toContainEqual({
      provide: TOP7_SERVICE,
      useExisting: ListService,
    });
  });
});
