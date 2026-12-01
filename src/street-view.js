let survey;
const source='https://kartaview.org/details/';
export function streetCameras(){
  return survey??=fetch(new URL('../research/street-cameras.json',import.meta.url)).then(r=>{
    if(!r.ok)throw Error('Street imagery unavailable');return r.json();
  }).catch(e=>{survey=null;throw e});
}
export function streetPhotograph(frame,rows,index,walk){
  frame.querySelector('.camera-photo')?.remove();
  const article=document.createElement('section');article.className='camera-photo';article.setAttribute('aria-label','Street photograph');
  article.innerHTML='<div class="camera-toolbar"><button class="camera-back">← Map</button><strong></strong></div><img alt=""><div class="camera-info"><span></span><a target="_blank" rel="noopener">Original ↗</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a></div><div class="camera-pager"><button class="camera-prev" aria-label="Previous street photograph">←</button><output></output><button class="camera-next" aria-label="Next street photograph">→</button><button class="camera-walk">Stand here</button></div>';
  frame.append(article);const back=article.querySelector('.camera-back');back.focus({preventScroll:true});
  const sequence=rows.filter(r=>r.street===rows[index].street);
  let i=sequence.indexOf(rows[index]);
  function show(){const v=sequence[i];const img=article.querySelector('img');img.src=new URL('../assets/references/street-cameras/'+v.id+'.webp',import.meta.url);img.alt=v.street+' street-level view captured '+v.date;
    article.querySelector('strong').textContent=v.street;
    article.querySelector('.camera-info span').textContent=v.date+' · '+v.h+'°'+(v.est?' estimated':'')+' · '+v.credit+' · ';
    article.querySelector('.camera-info a').href=source+v.seq+'/'+v.frame+'/track-info';article.querySelector('output').textContent=(i+1)+' / '+sequence.length;
    article.querySelector('.camera-prev').disabled=i===0;article.querySelector('.camera-next').disabled=i===sequence.length-1;
  }
  back.onclick=()=>{article.remove();frame.querySelector('.map').focus({preventScroll:true})};
  article.querySelector('.camera-prev').onclick=()=>{if(i>0){i--;show()}};
  article.querySelector('.camera-next').onclick=()=>{if(i<sequence.length-1){i++;show()}};
  article.querySelector('.camera-walk').onclick=()=>{const v=sequence[i];walk(v.x,v.z,v.h,0)};show();
}
