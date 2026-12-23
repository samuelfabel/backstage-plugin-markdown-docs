import { DrawioAddon, LikeC4Addon } from 'backstage-plugin-markdown-docs';

describe('draw.io and LikeC4 addons', () => {
  it('are exported from the main frontend plugin', () => {
    expect(typeof DrawioAddon).toBe('function');
    expect(typeof LikeC4Addon).toBe('function');
  });
});
