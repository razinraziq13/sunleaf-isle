import * as THREE from 'three';
type WaterGrid = { type: string }[][];

// A continuous SDF keeps the surf seamless across chunk seams (1x on 600x600 for ~360 KB GPU texture & instant boot).
function shoreline(cells: WaterGrid) {
  const scale = cells.length >= 400 ? 1 : cells.length > 128 ? 2 : 4;
  const shift = scale === 4 ? 2 : scale === 2 ? 1 : 0;
  const mask = scale - 1;
  const n = cells.length * scale;
  const stepCard = scale === 4 ? 12 : scale === 2 ? 24 : 48;
  const stepDiag = scale === 4 ? 17 : scale === 2 ? 34 : 68;
  const d = new Uint8Array(n * n).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const type = cells[y >> shift][x >> shift].type;
    if (type !== 'water' && type !== 'bridge') d[y * n + x] = 0;
    if (scale > 1 && type === 'bridge' && ((x & mask) === 0 || (x & mask) === mask) && (y & mask) === (scale >> 1)) d[y * n + x] = 0;
  }
  for (const step of [1, -1]) {
    for (let i = 0; i < d.length; i++) {
      const j = step === 1 ? i : d.length - 1 - i;
      const prev = j - step * n;
      d[j] = Math.min(d[j], (d[j - step] ?? 255) + stepCard, (d[prev] ?? 255) + stepCard,
        (d[prev - 1] ?? 255) + stepDiag, (d[prev + 1] ?? 255) + stepDiag);
    }
  }
  const map = new THREE.DataTexture(d, n, n, THREE.RedFormat);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function lagoon(cells: WaterGrid, width=cells.length+160, height=width) {
  const field = shoreline(cells);
  const time = { value: 0 };
  const sunlight = { value:1 };
  const mat = new THREE.MeshStandardMaterial({
    transparent:true, opacity:.9, roughness:.28, metalness:.08, color:0x47d2d9, depthWrite:false,
  });
  mat.addEventListener('dispose', () => field.dispose());
  mat.onBeforeCompile = shader => {
    shader.uniforms.sunlight = sunlight;
    shader.uniforms.shore = { value: field };
    shader.uniforms.tide = time;
    shader.vertexShader = 'varying vec2 sea;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      sea = (modelMatrix*vec4(position,1.)).xz;`);
    shader.fragmentShader = 'varying vec2 sea; uniform sampler2D shore; uniform float tide; uniform float sunlight;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `
      float depth = texture2D(shore, sea / ${cells.length.toFixed(1)} + .5).r;
      float wave = sin(sea.y*5.6 + 1.35*sin(sea.x*2.4+tide) + tide*1.85);
      float ripple = sin(sea.y*10.5 + sin(sea.x*2.9-tide)*1.7 - tide*1.45);
      float glint = smoothstep(1.68,1.98,wave+ripple);
      float band = .052 + .016*wave + .01*sin(sea.x*3.6+tide*2.1);
      float foam = 1.-smoothstep(band,band+.015,depth);
      foam += (1.-smoothstep(.001,.008,abs(depth-band-.032)))*smoothstep(.1,1.,ripple);
      vec3 coast = mix(vec3(.09,.84,.74),diffuseColor.rgb,.42);
      diffuseColor.rgb=mix(coast,vec3(.012,.21,.54),smoothstep(.0,.86,depth));
      diffuseColor.rgb*=.99+.05*wave+.04*ripple;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.99,.995,1.),clamp(foam,0.,1.));
      diffuseColor.a = mix(.72,.97,max(clamp(foam,0.,1.),depth));`)
      .replace('#include <emissivemap_fragment>',`
      totalEmissiveRadiance += sunlight * vec3(1.,.98,.88) * glint * (0.18+0.82*sin(sea.x*8.5+tide)*sin(sea.x*8.5+tide));`);
  };
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(width,height),mat);
  surface.rotation.x = -Math.PI/2;
  surface.position.y = -.036;
  surface.receiveShadow = true;
  surface.renderOrder = -2;
  return { surface, time, sunlight };
}
