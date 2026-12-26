import * as THREE from 'three';
type WaterGrid = { type: string }[][];

// A quarter-tile distance field keeps the surf continuous across chunk seams.
function shoreline(cells: WaterGrid) {
  const n = cells.length * 4;
  const d = new Uint8Array(n*n).fill(255);
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    const type = cells[y>>2][x>>2].type;
    if (type !== 'water' && type !== 'bridge') d[y*n+x] = 0;
    if (type === 'bridge' && (x%4===0 || x%4===3) && y%4===1) d[y*n+x] = 0;
  }
  for (const step of [1,-1]) {
    for (let i=0; i<d.length; i++) {
      const j = step===1 ? i : d.length-1-i;
      const prev = j-step*n;
      d[j] = Math.min(d[j], (d[j-step]??255)+12, (d[prev]??255)+12,
        (d[prev-1]??255)+17, (d[prev+1]??255)+17);
    }
  }
  const map = new THREE.DataTexture(d,n,n,THREE.RedFormat);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function lagoon(cells: WaterGrid, width=cells.length+160, height=width) {
  const field = shoreline(cells);
  const time = { value: 0 };
  const sunlight = { value:1 };
  const mat = new THREE.MeshStandardMaterial({
    transparent:true, opacity:.88, roughness:.64, color:0x58d8d3, depthWrite:false,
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
      float wave = sin(sea.y*6.0 + 1.3*sin(sea.x*2.7+tide) + tide*1.9);
      float ripple = sin(sea.y*11.0 + sin(sea.x*3.1-tide)*1.8 - tide*1.4);
      float glint = smoothstep(1.77,1.99,wave+ripple);
      float band = .047 + .014*wave + .009*sin(sea.x*4.+tide*2.);
      float foam = 1.-smoothstep(band,band+.012,depth);
      foam += (1.-smoothstep(.001,.007,abs(depth-band-.029)))*smoothstep(.15,1.,ripple);
      vec3 coast = mix(vec3(.04,.76,.6),diffuseColor.rgb,.46);
      diffuseColor.rgb=mix(coast,vec3(.008,.16,.43),smoothstep(.0,.89,depth));
      diffuseColor.rgb*=.98+.045*wave+.035*ripple;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),foam);
      diffuseColor.a = mix(.76,.98,max(foam,depth));`)
      .replace('#include <emissivemap_fragment>',`
      totalEmissiveRadiance += sunlight * vec3(1.,.98,.85) * glint * (0.14+0.77*sin(sea.x*9.+tide)*sin(sea.x*9.+tide));`);
  };
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(width,height),mat);
  surface.rotation.x = -Math.PI/2;
  surface.position.y = -.036;
  surface.receiveShadow = true;
  surface.renderOrder = -2;
  return { surface, time, sunlight };
}
