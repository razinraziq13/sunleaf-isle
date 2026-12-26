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
  let scenePass: RenderPass | undefined;
  let bloom: SoftBloom | undefined;
  let output: OutputPass | undefined;
  let bloomEnabled = true;
  let bloomFailed = false;
  let contextLost = false;
  let lastDrawCalls = 0;

  function disposeComposer() {
    if (!composer) return;
    try {
      bloom?.dispose();
      output?.dispose();
      composer.dispose();
    } catch {
      // Ignore disposal errors after context loss
    }
    composer = undefined;
    scenePass = undefined;
    bloom = undefined;
    output = undefined;
  }

  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    contextLost = true;
    disposeComposer();
  });

  renderer.domElement.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    disposeComposer();
  });

  return {
    isContextLost() {
      return contextLost;
    },
    getDrawCalls() {
      return lastDrawCalls;
    },
    setBloomEnabled(enabled: boolean) {
      bloomEnabled = enabled;
      if (!enabled) disposeComposer();
    },
    resize() {
      if (contextLost || !composer) return;
      try {
        composer.setPixelRatio(renderer.getPixelRatio());
        composer.setSize(innerWidth, innerHeight);
      } catch {
        bloomFailed = true;
        disposeComposer();
      }
    },
    draw(scene: THREE.Scene, camera: THREE.Camera) {
      if (contextLost) return;
      renderer.info.autoReset = false;
      renderer.info.reset();
      const useBloom = bloomEnabled && !bloomFailed && renderer.shadowMap.enabled;
      if (!useBloom) {
        disposeComposer();
        renderer.render(scene, camera);
        lastDrawCalls = renderer.info.render.calls;
        renderer.info.autoReset = true;
        return;
      }
      try {
        if (!composer || !scenePass) {
          composer = new EffectComposer(renderer);
          scenePass = new RenderPass(scene, camera);
          bloom = new SoftBloom(new THREE.Vector2(1, 1), 0.28, 0.6, 0.88);
          output = new OutputPass();
          composer.addPass(scenePass);
          composer.addPass(bloom);
          composer.addPass(output);
        }
        scenePass.scene = scene;
        scenePass.camera = camera;
        composer.render();
      } catch (err) {
        console.warn('Bloom post-processing unavailable; falling back to direct render.', err);
        bloomFailed = true;
        disposeComposer();
        renderer.info.reset();
        renderer.render(scene, camera);
      }
      lastDrawCalls = renderer.info.render.calls;
      renderer.info.autoReset = true;
    },
  };
}
