import {
  BackSide,
  BoxGeometry,
  DirectionalLight,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderChunk,
  type WebGLRenderer,
} from "three";
import { tint } from "./kit";

// Five taps grain badly at the radius a soft studio shadow needs.
const five = /shadow = \(\s*texture\( shadowMap[\s\S]*?\) \* 0\.2;/;
ShaderChunk.shadowmap_pars_fragment = ShaderChunk.shadowmap_pars_fragment.replace(
  five,
  `shadow = 0.0;
				for ( int tap = 0; tap < 18; tap ++ )
					shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( tap, 18, phi ) * radius, shadowCoord.z ) );
				shadow /= 18.0;`,
);

/** A photo studio: warm walls, one big softbox, two strips. Its only job is to be reflected. */
export function studio(renderer: WebGLRenderer) {
  const room = new Scene();
  room.add(
    new Mesh(
      new BoxGeometry(20, 14, 20),
      [0.62, 0.62, 1.5, 0.95, 0.7, 0.5].map(
        (level) => new MeshBasicMaterial({ color: tint(0xfff7ee, level), side: BackSide }),
      ),
    ),
  );
  for (const [level, w, h, x, y, z] of [
    [13, 7, 5, -3, 6.6, 3],
    [9, 1.4, 9, -9, 1.5, 4.5],
    [6, 1, 9, 9.4, 1, -1],
    [5, 6, 1.2, 4, 3.6, 9.4],
  ]) {
    const panel = new Mesh(
      new PlaneGeometry(w, h),
      new MeshBasicMaterial({ color: tint(0xfffaf2, level), side: DoubleSide }),
    );
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.03);
  generator.dispose();
  room.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    node.geometry.dispose();
    for (const material of [node.material].flat()) material.dispose();
  });
  return target;
}

export function keyLight(mapSize: number) {
  const key = new DirectionalLight(0xfff4e6, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(mapSize);
  key.shadow.radius = 14;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 1.2;
  return key;
}
