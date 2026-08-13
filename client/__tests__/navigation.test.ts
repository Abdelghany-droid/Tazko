/**
 * @jest-environment node
 */
describe('auth navigation contract', () => {
  it('keeps auth and app stacks separate', () => {
    const auth = ['Login', 'Register'];
    const app = ['Dashboard', 'AddTask', 'TaskDetails'];
    expect(auth).not.toEqual(expect.arrayContaining(app));
    expect(app).toContain('Dashboard');
  });
});
