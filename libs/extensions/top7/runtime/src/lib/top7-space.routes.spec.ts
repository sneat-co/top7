import { top7SpaceRoutes } from './top7-space.routes';

describe('top7SpaceRoutes', () => {
  it('redirects a Space root to the seven-seat board', () => {
    const children = top7SpaceRoutes[0]?.children ?? [];
    expect(
      children.find((route) => route.path === '' && route.pathMatch === 'full')
        ?.redirectTo,
    ).toBe('top7');
  });

  it('exposes the cold-linkable top7 route', () => {
    const route = top7SpaceRoutes[0]?.children?.find(
      (candidate) => candidate.path === 'top7',
    );
    expect(typeof route?.loadComponent).toBe('function');
  });
});
