import * as T from 'three';

// The light both objects share.
export const light = (renderer, scene) => {
  // a photo studio: a white ceiling, one long window, a warm card, dark flags for edge contrast
  const studio = new T.Scene();
  studio.background = new T.Color(.42, .42, .43);
  const card = (w, h, x, y, z, v, tint = [1, 1, 1]) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(tint[0] * v, tint[1] * v, tint[2] * v), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  };
  card(9, 5, -5, 8, 7, 9); card(2.2, 12, 10, 2, 5, 8); card(5, 3, 1, -9, 6, 1.6, [1, .8, .66]); card(7, 14, -12, -2, 2, .04); card(8, 3, 6, 9, -1, .03); card(2, 8, 4, 0, 13, .05);
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, .025).texture;
};

export const canvas = (size, fn) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  fn(cv.getContext('2d'), size);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
};
