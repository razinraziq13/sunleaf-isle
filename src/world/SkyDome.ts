import * as THREE from 'three';

export function skyDome() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite:false,
    uniforms:{
      horizon: { value:new THREE.Color() }, zenith:{value:new THREE.Color()},
      sunDir:{ value:new THREE.Vector3() }, night:{ value:0 }, clock:{ value:0 }, clarity:{value:1},
    },
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 horizon,zenith,sunDir;
      uniform float night,clock,clarity;
      float hash(vec2 p){return fract(sin(dot(p,vec2(41.33,27.63)))*4211.51);}
      void main(){
        vec3 d=normalize(ray);
        float h=max(d.y,0.);
        vec3 mid=mix(horizon,zenith,.59);
        vec3 color=mix(horizon,mid,smoothstep(.0,.29,h));
        color=mix(color,zenith,smoothstep(.28,.94,h));
        float light=max(dot(d,sunDir),0.);
        color+=vec3(1.,.62,.27)*clarity*(1.-night)*(pow(light,11.)*.48+pow(light,160.)*1.6);
        if(night>.001){
          vec2 uv=d.xz/(1.+h)*108.;
          vec2 cell=floor(uv);
          float id=hash(cell);
          vec2 p=fract(uv)-.25-.5*vec2(hash(cell+1.),hash(cell+4.));
          float star=(1.-smoothstep(.015,.145,length(p)))*step(.91,id);
          vec3 moonDir=normalize(vec3(-.36,.092,-1.));
          float r=distance(d,moonDir);
          float moon=(1.-smoothstep(.038,.041,r))*smoothstep(.034,.037,distance(d,normalize(moonDir+vec3(.019,.014,0.))));
          color+=night*clarity*(vec3(.79,.86,1.)*(star*(1.+.55*sin(clock*1.6+id*200.))*smoothstep(.005,.065,h)+.25*exp(-r*17.))+vec3(2.8,2.45,1.76)*moon);
        }
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1,32,16), material);
  dome.frustumCulled = false;
  dome.renderOrder = 2;
  return dome;
}
