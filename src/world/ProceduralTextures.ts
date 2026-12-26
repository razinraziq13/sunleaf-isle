import * as THREE from 'three';

type Finish = 'grass' | 'earth' | 'soil' | 'sand' | 'planks' | 'cobbles' | 'shingles' | 'shadow';
const library = new Map<Finish, THREE.CanvasTexture>();

export function texture(finish: Finish): THREE.CanvasTexture {
  const cached = library.get(finish);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  if (!c) {
    const fallback = new THREE.CanvasTexture(canvas);
    fallback.colorSpace = THREE.SRGBColorSpace;
    fallback.userData.shared = true;
    library.set(finish, fallback);
    return fallback;
  }
  let seed = 1933;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  c.fillStyle = '#faf8ee';
  c.fillRect(0, 0, 128, 128);
  if (finish === 'shadow') {
    c.clearRect(0, 0, 128, 128);
    const fade = c.createRadialGradient(64,64,0,64,64,64);
    fade.addColorStop(0, '#321e39aa');
    fade.addColorStop(.55, '#46233755');
    fade.addColorStop(1, '#48244300');
    c.fillStyle = fade;
    c.fillRect(0,0,128,128);
  } else if (finish === 'shingles' || finish === 'cobbles') {
    const roof = finish === 'shingles';
    c.fillStyle = roof ? '#965e56' : '#afa488';
    c.fillRect(0,0,128,128);
    const h = roof ? 16 : 32;
    for (let row = -1; row < 128/h; row++) {
      for (let i = -1; i < 4; i++) {
        const x = i*32 + (row & 1)*16;
        const y = row*h;
        c.fillStyle = ['#faf0de','#ffeccc','#e9ddd1','#ede6d2','#fff7ee'][Math.floor(random()*5)];
        c.beginPath();
        if (typeof c.roundRect === 'function') {
          c.roundRect(x+1,y+1,30,h+(roof ? 4 : -2),roof ? [1,1,7,7] : 5+random()*4);
        } else {
          c.rect(x+1,y+1,30,h+(roof ? 4 : -2));
        }
        c.fill();
        c.strokeStyle = '#6a4c3b38';
        c.stroke();
        c.fillStyle = '#ffffff60';
        c.fillRect(x+6,y+3,18,2);
      }
    }
  } else if (finish === 'sand' || finish === 'soil' || finish === 'planks') {
    const wood = finish === 'planks', soil = finish === 'soil';
    for (let i=0; i< (wood ? 4 : 8); i++) {
      const y = i * (wood ? 32 : 16);
      for (let j=0; j<(wood ? 6 : 2); j++) {
        c.strokeStyle = j === 0 ? (wood ? '#6a392ead' : soil ? '#693a265c' : '#d1925340') : '#98613a27';
        c.lineWidth = j === 0 ? (soil ? 5 : 2.5) : 1;
        c.beginPath();
        for (let x=0; x<=128; x+=4) {
          c.lineTo(x,y+5*j+(wood && !j ? 0 : Math.sin(x*Math.PI/64+i+j)*3));
        }
        c.stroke();
      }
      if (wood) {
        c.beginPath();
        c.ellipse(15+random()*97,y+16,7,3,0,0,Math.PI*2);
        c.strokeStyle='#7c492768';
        c.stroke();
      }
    }
  }
  if (finish !== 'shadow') {
    for (let i=0; i<230; i++) {
      const x=random()*128, y=random()*128;
      c.fillStyle = random()>.5 ? '#ffffff80' : '#7a4b2925';
      if (finish==='grass' && i<48) {
        c.fillStyle = i%2 ? '#77934859' : '#fffab6c0';
        c.beginPath();
        c.moveTo(x,y); c.lineTo(x-4,y-7); c.lineTo(x+1,y-3); c.lineTo(x+4,y-9); c.lineTo(x+3,y);
        c.fill();
      } else {
        c.beginPath();
        c.ellipse(x,y,random()*(finish==='earth'?5:2),random()*1.6,0,0,Math.PI*2);
        c.fill();
      }
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  map.userData.shared = true;
  library.set(finish, map);
  return map;
}

export function groundShadow(parent: THREE.Object3D, width: number, depth: number) {
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width,depth), new THREE.MeshBasicMaterial({
    map: texture('shadow'), transparent:true, depthWrite:false, opacity:.68,
    polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
  }));
  shadow.rotation.x = -Math.PI/2;
  shadow.position.y = .014;
  parent.add(shadow);
}
