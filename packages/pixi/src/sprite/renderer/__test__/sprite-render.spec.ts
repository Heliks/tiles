import { SpriteRender } from '../sprite-render';


it('omits optional fields when serializing a sprite without them', () => {
  const sprite = new SpriteRender({ file: 'tree.png' } as any, 0);
  const data = sprite.serialize(undefined!);

  expect(data).not.toHaveProperty('material');
  expect(data).not.toHaveProperty('layer');
});
