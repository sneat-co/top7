import { top7Routes } from './top7-routing';

describe('top7Routes', () => {
  it('exposes the lists overview route', () => {
    expect(top7Routes.some((r) => r.path === 'lists')).toBe(true);
  });

  it('exposes the list detail route with listType + listID params', () => {
    expect(
      top7Routes.some((r) => r.path === 'list/:listType/:listID'),
    ).toBe(true);
  });

  it('lazy-loads every route via loadComponent', () => {
    for (const route of top7Routes) {
      expect(typeof route.loadComponent).toBe('function');
    }
  });
});
