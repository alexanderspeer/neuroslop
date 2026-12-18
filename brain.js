import * as THREE from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {regions,atlas} from './data.js';

const regionByLabel=new Map(regions.map(r=>[r.label,r]));
const regionById=new Map(regions.map(r=>[r.id,r]));
const transform=([x,y,z])=>new THREE.Vector3(-y,z-10,-x);
const DEFAULT='spl-11';

async function loadPack(pack,onProgress){
  const response=await fetch(`./assets/spl/${pack.file}`);
  if(!response.ok)throw new Error(`Could not load supplied atlas group: ${pack.group}`);
  const buffer=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const view=new DataView(buffer);
  if(view.getUint32(0,true)!==0x53504C41||view.getUint32(4,true)!==1)throw new Error('Invalid SPL model pack');
  const count=view.getUint32(8,true),models=[];
  let offset=12;
  for(let i=0;i<count;i++){
    const label=view.getUint32(offset,true),vertices=view.getUint32(offset+4,true),triangles=view.getUint32(offset+8,true),hasNormals=view.getUint32(offset+12,true);offset+=16;
    const positions=new Float32Array(buffer,offset,vertices*3);offset+=vertices*12;
    const indices=new Uint32Array(buffer,offset,triangles*3);offset+=triangles*12;
    const normals=hasNormals?new Float32Array(buffer,offset,vertices*3):null;
    if(normals)offset+=vertices*12;
    models.push({label,positions,indices,normals});
  }
  if(offset!==buffer.byteLength)throw new Error('SPL model pack length mismatch');
  onProgress();
  return models;
}

export async function createBrain(onSelect,onReturnToWhole){
  const host=document.querySelector('#canvas-host');
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setClearColor(0xffffff,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.1;
  host.appendChild(renderer.domElement);
  // A closer-than-needed near plane wastes depth precision on overlapping atlas surfaces.
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,1,2500);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.enablePan=true;controls.screenSpacePanning=true;
  controls.minDistance=18;controls.maxDistance=1200;
  scene.add(new THREE.AmbientLight(0xffffff,1));
  for(const [color,intensity,position] of [[0xfff7ef,2.6,[-120,180,230]],[0xe7edff,1.6,[130,50,-200]],[0xffffff,.8,[-40,-180,0]]]){
    const light=new THREE.DirectionalLight(color,intensity);light.position.set(...position);scene.add(light);
  }
  const meshes=[],meshById=new Map(),neutral=new THREE.Color('#d9dce1');
  const cutPlane=new THREE.Plane();
  let cutAxis='none',cutPosition=50,cutFlipped=false;
  // Model coordinates are transformed from LPS [x,y,z] to [-y,z-10,-x].
  const brainRegions=regions.filter(r=>r.group!=='head-neck');
  const cutRanges={
    axial:[Math.min(...brainRegions.map(r=>r.bounds[0][2]))-10,Math.max(...brainRegions.map(r=>r.bounds[1][2]))-10],
    coronal:[-Math.max(...brainRegions.map(r=>r.bounds[1][1])),-Math.min(...brainRegions.map(r=>r.bounds[0][1]))],
    sagittal:[-Math.max(...brainRegions.map(r=>r.bounds[1][0])),-Math.min(...brainRegions.map(r=>r.bounds[0][0]))],
  };
  function updateCut(){
    if(cutAxis==='none'){
      renderer.clippingPlanes=[];
    }else{
      const [min,max]=cutRanges[cutAxis],value=min+(max-min)*cutPosition/100;
      const initialSign=cutAxis==='coronal'?1:-1;
      const sign=cutFlipped?-initialSign:initialSign;
      cutPlane.normal.set(cutAxis==='coronal'?sign:0,cutAxis==='axial'?sign:0,cutAxis==='sagittal'?sign:0);
      cutPlane.constant=-sign*value;
      renderer.clippingPlanes=[cutPlane];
    }
    document.querySelector('#cut-plane').value=cutAxis;
    document.querySelector('#cut-position').value=cutPosition;
    document.querySelector('#cut-position-value').textContent=`${cutPosition}%`;
    document.querySelector('#cut-position-control').hidden=cutAxis==='none';
    document.querySelector('#cut-flip').hidden=cutAxis==='none';
    dirty=true;
  }
  let selected=DEFAULT,focus=false,showLabel=true,hemisphere='both',isolated=false,currentView='anterior',dirty=true,layer='whole',cortexOpacity=.12,quizHighlight=false,customPool=null,customPoolOption='';
  const enabledGroups=new Set(['deep','thalamus','hypothalamus','brainstem','cerebellum','tracts','ventricles','sulci']);
  let loaded=0;
  const packs=await Promise.all(atlas.packs.map(pack=>loadPack(pack,()=>{
    const message=document.querySelector('#model-loading span');
    if(message)message.textContent=`Loading your SPL-PNL meshes · ${++loaded}/${atlas.packs.length} anatomical groups`;
  })));
  for(const data of packs.flat()){
    const r=regionByLabel.get(data.label);
    if(!r)throw new Error(`Unrecognized source label: ${data.label}`);
    const geometry=new THREE.BufferGeometry();
    // Rigid axis permutation only. These are the user's exact VTK coordinates.
    for(let i=0;i<data.positions.length;i+=3){
      const x=data.positions[i],y=data.positions[i+1],z=data.positions[i+2];
      data.positions[i]=-y;data.positions[i+1]=z-10;data.positions[i+2]=-x;
      if(data.normals){
        const nx=data.normals[i],ny=data.normals[i+1],nz=data.normals[i+2];
        data.normals[i]=-ny;data.normals[i+1]=nz;data.normals[i+2]=-nx;
      }
    }
    geometry.setAttribute('position',new THREE.BufferAttribute(data.positions,3));
    geometry.setIndex(new THREE.BufferAttribute(data.indices,1));
    if(data.normals)geometry.setAttribute('normal',new THREE.BufferAttribute(data.normals,3));
    else geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const material=new THREE.MeshStandardMaterial({color:r.color,roughness:.73,side:THREE.DoubleSide});
    const mesh=new THREE.Mesh(geometry,material);mesh.name=r.id;mesh.userData.region=r;
    scene.add(mesh);meshes.push(mesh);meshById.set(r.id,mesh);
  }
  const region=()=>regionById.get(selected);
  const centerOf=r=>transform(r.center);
  const visibleSide=r=>hemisphere==='both'||r.hemisphere===hemisphere||r.hemisphere==='midline';
  function syncUI(){
    document.querySelector('#hemisphere-select').value=hemisphere;
    document.querySelector('#anatomy-layer').value=customPoolOption||layer;
    document.querySelector('#deep-controls').hidden=layer==='cortex'||!!customPool;
    document.querySelector('#opacity-control').hidden=layer!=='context'&&layer!=='whole';
    document.querySelector('#cortex-opacity').value=cortexOpacity;
    document.querySelector('#isolate-region').classList.toggle('active',isolated);
    document.querySelector('#isolate-region').setAttribute('aria-pressed',String(isolated));
    document.querySelectorAll('[data-structure-group]').forEach(input=>input.checked=enabledGroups.has(input.dataset.structureGroup));
  }
  function updateMaterials(){
    for(const [index,mesh] of meshes.entries()){
      const r=mesh.userData.region,active=r.id===selected,cortex=r.type==='cortex';
      mesh.visible=visibleSide(r)&&(!customPool||customPool.has(r.id))&&(!isolated||active)&&(cortex?layer!=='deep':layer!=='cortex'&&(customPool||enabledGroups.has(r.group)));
      const context=cortex&&(layer==='context'||layer==='whole');
      const dimmed=focus&&!active;
      const transparent=context||focus;
      // Transparent double-sided surfaces accumulate layers and fight over
      // depth at shared boundaries. Keep those surfaces front-facing.
      const side=(context||dimmed)?THREE.FrontSide:THREE.DoubleSide;
      if(mesh.material.transparent!==transparent||mesh.material.side!==side)mesh.material.needsUpdate=true;
      mesh.material.color.set(quizHighlight&&active?'#d99154':context||dimmed?neutral:r.color);
      mesh.material.opacity=context?cortexOpacity:dimmed?.13:1;
      mesh.material.transparent=transparent;
      mesh.material.depthWrite=!context&&(!focus||active);
      mesh.material.side=side;
      // The supplied atlas includes adjacent meshes with coincident faces.
      // A small stable per-mesh depth bias reduces flickering at those faces.
      mesh.material.polygonOffset=cutAxis!=='none'&&!transparent;
      mesh.material.polygonOffsetFactor=0;
      mesh.material.polygonOffsetUnits=(index%16)+1;
      mesh.renderOrder=focus&&active?10:context?0:1;
    }
    syncUI();dirty=true;
  }
  function setView(view='lateral',close=false){
    currentView=view;
    const side=hemisphere==='right'?-1:1,r=region();
    const target=close?centerOf(r):new THREE.Vector3(5,-10,hemisphere==='both'?0:side*15);
    const directions={
      medial:[0,.06,-side],superior:[0,1,.06*side],inferior:[-.08,-1,.06*side],
      anterior:[-1,.04,.15*side],posterior:[1,.03,-.15*side],lateral:[-.04,.04,side],
    };
    const size=Math.max(...r.bounds[0].map((v,i)=>r.bounds[1][i]-v));
    const distance=close?Math.max(65,size*3.3):layer==='deep'?240:350;
    camera.position.copy(target).addScaledVector(new THREE.Vector3(...directions[view]).normalize(),distance);
    controls.target.copy(target);controls.update();
    document.querySelector('#view-name').textContent=`${hemisphere==='both'?'Bilateral + midline':hemisphere==='left'?'Left + midline':'Right + midline'} · ${view} · SPL-PNL`;
    document.querySelector('#camera-select').value=view;
    document.querySelectorAll('.orientation').forEach(el=>el.style.display=view==='lateral'&&hemisphere!=='right'?'':'none');
    dirty=true;
  }
    updateMaterials();setView('anterior');
  const label=document.querySelector('#brain-label');
  const resize=()=>{
    const {width,height}=host.getBoundingClientRect();if(!width||!height)return;
    renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();dirty=true;
  };
  new ResizeObserver(resize).observe(host);resize();
  controls.addEventListener('change',()=>{dirty=true;});
  controls.addEventListener('start',()=>{
    document.querySelector('#view-name').textContent='Free orbit · right-drag to pan · native SPL-PNL meshes';
    document.querySelectorAll('.orientation').forEach(el=>el.style.display='none');
  });
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  function hitAt(e){
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
    raycaster.setFromCamera(pointer,camera);
    const targets=meshes.filter(m=>m.visible&&!(layer==='context'&&m.userData.region.type==='cortex'));
    const hits=raycaster.intersectObjects(targets).filter(hit=>cutAxis==='none'||cutPlane.distanceToPoint(hit.point)>=0);
    return hits.find(h=>h.object.material.opacity===1)||hits[0];
  }
  let start={x:0,y:0};
  renderer.domElement.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY};});
  renderer.domElement.addEventListener('pointerup',e=>{
    if(e.button!==0||e.detail>1||Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)return;
    const hit=hitAt(e);
    if(hit)onSelect(hit.object.name,{navigate:false});
  });
  renderer.domElement.addEventListener('dblclick',e=>{
    const hit=hitAt(e);
    if(hit?.object.name===selected&&(focus||isolated))onReturnToWhole();
  });
  function updateLabel(){
    const r=region(),center=centerOf(r),clipped=cutAxis!=='none'&&cutPlane.distanceToPoint(center)<0,point=center.project(camera),w=host.clientWidth,h=host.clientHeight;
    label.style.left=`${Math.max(15,Math.min(w-label.offsetWidth-15,(point.x+1)/2*w-70))}px`;
    label.style.top=`${Math.max(65,Math.min(h-55,(-point.y+1)/2*h-65))}px`;
    label.style.display=showLabel&&!clipped&&meshById.get(selected).visible&&point.z<1?'flex':'none';
  }
  function animate(){
    requestAnimationFrame(animate);
    if(host.clientWidth&&host.clientHeight){controls.update();if(dirty){updateLabel();renderer.render(scene,camera);dirty=false;}}
  }
  animate();document.querySelector('#model-loading').remove();
  return {
    select(id,navigate=true){
      if(!regionById.has(id))return;
      selected=id;
      if(navigate){
        const r=region();
        if(!customPool){
          if(layer!=='whole')hemisphere=r.hemisphere==='midline'?'both':r.hemisphere;
          if(r.type==='cortex')layer='cortex';
          else{if(layer==='cortex')layer='deep';if(r.group==='sulci')layer='context';enabledGroups.add(r.group);}
        }
        updateMaterials();setView(layer==='whole'?'anterior':r.view,layer!=='whole'&&r.group==='head-neck');
      }else updateMaterials();
    },
    focus(value){focus=value;updateMaterials();},
    isolate(value){isolated=value;updateMaterials();setView(region().view,value||region().group==='head-neck');},
    labels(value){showLabel=value;dirty=true;},
    hemisphere(value){hemisphere=value;updateMaterials();setView(currentView,region().group==='head-neck');},
    layer(value){
      customPool=null;customPoolOption='';layer=value;isolated=false;
      if(value==='whole'){
        enabledGroups.clear();
        ['deep','thalamus','hypothalamus','brainstem','cerebellum','tracts','ventricles','sulci'].forEach(g=>enabledGroups.add(g));
        hemisphere='both';
        currentView='anterior';
      }
      updateMaterials();setView(currentView,region().group==='head-neck');
    },
    pool(ids,option){
      customPool=new Set(ids);customPoolOption=option;isolated=false;
      layer=ids.every(id=>regionById.get(id)?.type==='cortex')?'cortex':'whole';
      enabledGroups.clear();ids.forEach(id=>{const r=regionById.get(id);if(r)enabledGroups.add(r.group);});
      hemisphere='both';updateMaterials();
    },
    group(group,visible){if(visible)enabledGroups.add(group);else enabledGroups.delete(group);updateMaterials();},
    opacity(value){cortexOpacity=value;updateMaterials();},
    cut(axis,position=cutPosition,flipped=cutFlipped){
      if(axis!=='none'&&!cutRanges[axis])return;
      const changed=axis!==cutAxis;
      cutAxis=axis;cutPosition=Math.max(0,Math.min(100,Number(position)));cutFlipped=flipped;
      updateCut();
      if(changed)updateMaterials();
      if(changed&&axis!=='none')setView(({axial:'superior',coronal:'anterior',sagittal:'lateral'})[axis]);
    },
    view(value){if(value==='medial'&&hemisphere==='both'&&region().hemisphere!=='midline'){hemisphere=region().hemisphere;updateMaterials();}setView(value,isolated||region().group==='head-neck');},
    reset(){selected=DEFAULT;isolated=false;focus=false;hemisphere='both';layer='whole';customPool=null;customPoolOption='';cutAxis='none';cutPosition=50;cutFlipped=false;updateCut();enabledGroups.clear();['deep','thalamus','hypothalamus','brainstem','cerebellum','tracts','ventricles','sulci'].forEach(g=>enabledGroups.add(g));updateMaterials();setView('anterior');},
    zoom(factor){camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);controls.update();dirty=true;},
    snapshot(id){
      const old={selected,focus,hemisphere,isolated,layer,quizHighlight,customPool,customPoolOption,groups:[...enabledGroups],view:currentView,position:camera.position.clone(),target:controls.target.clone(),viewName:document.querySelector('#view-name').textContent};
      const oldSize=renderer.getSize(new THREE.Vector2());
      const oldClipping=renderer.clippingPlanes;renderer.clippingPlanes=[];
      selected=id;focus=true;quizHighlight=true;hemisphere=region().hemisphere==='midline'?'both':region().hemisphere;
      layer=region().type==='cortex'?'cortex':'deep';
      customPool=null;customPoolOption='';
      enabledGroups.clear();
      if(region().type!=='cortex')enabledGroups.add(region().group);
      // Native geometry stays unchanged; faded neighbors expose buried parcels.
      isolated=false;
      updateMaterials();setView(region().view,true);
      renderer.setSize(700,350,false);camera.aspect=2;camera.updateProjectionMatrix();renderer.render(scene,camera);
      const image=renderer.domElement.toDataURL('image/png');
      renderer.clippingPlanes=oldClipping;
      ({selected,focus,hemisphere,isolated,layer,quizHighlight,customPool,customPoolOption}=old);currentView=old.view;
      enabledGroups.clear();old.groups.forEach(g=>enabledGroups.add(g));
      updateMaterials();camera.position.copy(old.position);controls.target.copy(old.target);controls.update();
      document.querySelector('#view-name').textContent=old.viewName;document.querySelector('#camera-select').value=old.view;
      renderer.setSize(oldSize.x,oldSize.y,false);camera.aspect=oldSize.x/oldSize.y;camera.updateProjectionMatrix();dirty=true;
      return image;
    }
  };
}
