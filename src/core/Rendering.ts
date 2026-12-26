import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Keep the scene sharp and blur only a downsampled highlight buffer.
class SoftBloom extends UnrealBloomPass {
  override setSize(w:number, h:number) {
    super.setSize(Math.ceil(w*.5), Math.ceil(h*.5));
  }
}

export function createRendering(renderer: THREE.WebGLRenderer) {
  let composer: EffectComposer | undefined;
  let scenePass: RenderPass;
  let bloom: SoftBloom;
  let output: OutputPass;
  let bloomEnabled = true;
  let lastDrawCalls = 0;

  function disposeComposer() {
    if (!composer) return;
    bloom.dispose();
    output.dispose();
    composer.dispose();
    composer = undefined;
  }

  return {
    getDrawCalls() {
      return lastDrawCalls;
    },
    setBloomEnabled(enabled: boolean) {
      bloomEnabled = enabled;
      if (!enabled) disposeComposer();
    },
    resize() {
      composer?.setPixelRatio(renderer.getPixelRatio());
      composer?.setSize(innerWidth, innerHeight);
    },
    draw(scene:THREE.Scene, camera:THREE.Camera) {
      renderer.info.autoReset = false;
      renderer.info.reset();
      if (!bloomEnabled || !renderer.shadowMap.enabled) {
        disposeComposer();
        renderer.render(scene,camera);
        lastDrawCalls = renderer.info.render.calls;
        renderer.info.autoReset = true;
        return;
      }
      if (!composer) {
        composer = new EffectComposer(renderer);
        scenePass = new RenderPass(scene,camera);
        bloom = new SoftBloom(new THREE.Vector2(1,1),.28,.6,.88);
        output = new OutputPass();
        composer.addPass(scenePass);
        composer.addPass(bloom);
        composer.addPass(output);
      }
      scenePass.scene = scene;
      scenePass.camera = camera;
      composer.render();
      lastDrawCalls = renderer.info.render.calls;
      renderer.info.autoReset = true;
    },
  };
}
