// An interval is evidence of rendering cost only if the preceding animation
// frame actually drew the scene. Idle frames and background time are excluded.
export function createRenderBudget(maxRatio,software=false){
  const levels=[1,.80,.64];
  let level=software?2:0,submittedAt=null,first=true,average=17;
  let slow=0,fast=0,lastChange=-Infinity,lastMotion=-Infinity;
  function sample(milliseconds,t){
    if(!Number.isFinite(milliseconds)||milliseconds<1)return;
    const cost=Math.min(milliseconds,250);
    average=average*.76+cost*.24;
    slow=cost>34?slow+(cost>60?2:1):Math.max(0,slow-1);
    fast=cost<23?fast+1:0;
    if(software||t-lastChange<500)return;
    if(slow>=5&&level<2){level++;lastChange=t;slow=0;fast=0}
    else if(fast>=38&&level>0){level--;lastChange=t;fast=0}
  }
  return {
    frame(t,gpuMilliseconds=0){
      if(submittedAt!==null){
        if(first)first=false;
        else sample(Math.max(t-submittedAt,gpuMilliseconds),t);
        submittedAt=null;
      }else if(gpuMilliseconds>0)sample(gpuMilliseconds,t);
    },
    submitted(t){submittedAt=t},
    resetTiming(){submittedAt=null;first=true;lastMotion=-Infinity},
    get peopleInterval(){return software||average>51?Infinity:Math.max(100,Math.min(420,average*6))},
    setting(t,moving){
      if(moving)lastMotion=t;
      const traveling=t-lastMotion<650;
      return {ratio:maxRatio*(traveling?levels[level]:1),compactCrowns:traveling&&level===2};
    }
  };
}

export function measureRenderer(renderer,maxRatio){
  const gl=renderer.getContext();
  const names=gl.getExtension('WEBGL_debug_renderer_info');
  const description=names?gl.getParameter(names.UNMASKED_RENDERER_WEBGL):'';
  const software=/swiftshader|llvmpipe|software rasterizer|microsoft basic render/i.test(description);
  const budget=createRenderBudget(maxRatio,software);
  const extension=software?null:gl.getExtension('EXT_disjoint_timer_query_webgl2');
  let pending=null,open=false,count=0;
  return {
    budget,
    frame(t){
      if(gl.isContextLost()){pending=null;open=false;budget.resetTiming();return}
      let gpu=0;
      if(pending&&!open&&gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE)){
        if(!gl.getParameter(extension.GPU_DISJOINT_EXT))gpu=gl.getQueryParameter(pending,gl.QUERY_RESULT)/1e6;
        gl.deleteQuery(pending);pending=null;
      }
      budget.frame(t,gpu);
    },
    begin(){
      if(extension&&!pending&&++count%9===0&&!gl.isContextLost()){
        pending=gl.createQuery();
        if(pending){gl.beginQuery(extension.TIME_ELAPSED_EXT,pending);open=true}
      }
    },
    end(t){
      if(open){gl.endQuery(extension.TIME_ELAPSED_EXT);open=false}
      budget.submitted(t);
    }
  };
}

// Lamps and benches share city-wide instance batches. The renderer can cull a
// whole batch, but without this pass submits every lamp in Cambridge even if it
// is behind the camera. Keep the originals for collision, lighting and reuse.
export function surveyFurniture(T,scene){
  const group=scene.getObjectByName('Cambridge landscape');
  const eligible=/^(Lamp shafts|Cast iron lamp bases|Lamp finials|Opal lamp globes|Wooden bench slats|Bench frames|Weeks footbridge balustrades|Tree contact shadows)$/;
  const batches=[],frustum=new T.Frustum(),projection=new T.Matrix4(),transform=new T.Matrix4(),center=new T.Vector3();
  group?.updateWorldMatrix(true,true);
  for(const mesh of group?.children||[]){
    if(!mesh.isInstancedMesh||mesh.castShadow||mesh.instanceColor||!eligible.test(mesh.name))continue;
    mesh.geometry.computeBoundingSphere();mesh.computeBoundingSphere();
    const source=mesh.instanceMatrix.array.slice(),cells=new Map(),shape=mesh.geometry.boundingSphere;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,transform);transform.premultiply(mesh.matrixWorld);
      center.copy(shape.center).applyMatrix4(transform);
      const gx=Math.floor(center.x/70),gz=Math.floor(center.z/70),key=gx+','+gz;
      let cell=cells.get(key);
      if(!cell){cell={indices:[],sphere:new T.Sphere(new T.Vector3(gx*70+35,0,gz*70+35),0)};cells.set(key,cell)}
      cell.indices.push(i);
      cell.sphere.radius=Math.max(cell.sphere.radius,cell.sphere.center.distanceTo(center)+transform.getMaxScaleOnAxis()*shape.radius);
    }
    batches.push({mesh,source,cells:[...cells.values()],last:''});
  }
  return function update(camera,traveling){
    camera.updateWorldMatrix(true,false);
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const batch of batches){
      const selected=[];
      for(let i=0;i<batch.cells.length;i++){
        const sphere=batch.cells[i].sphere;
        if(frustum.intersectsSphere(sphere)&&(!traveling||camera.position.distanceTo(sphere.center)<180+sphere.radius))selected.push(i);
      }
      const key=selected.join(',')+';';if(key===batch.last)continue;
      batch.last=key;let count=0;
      for(const cell of selected)for(const id of batch.cells[cell].indices){
        batch.mesh.instanceMatrix.array.set(batch.source.subarray(id*16,id*16+16),count++*16);
      }
      batch.mesh.count=count;batch.mesh.instanceMatrix.needsUpdate=true;
    }
  };
}
