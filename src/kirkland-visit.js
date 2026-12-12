// Coordinates outside are in Cambridge. Inside they are in one of two
// independent, metre-scale scenes. Only the outside point belongs on the map.
import {EYE_HEIGHT} from './collision.js'

export const houseDoors=[
  {kind:'hall',name:'Kirkland House',enter:'dining hall & common rooms',exit:'Kirkland courtyard',
   outside:[-310.77,28.41],back:[-309.93,27.05,31.72],inside:[5.08,-1.74],start:[0,-1.82,180,1]},
  {kind:'hicks',name:'Hicks House',enter:'Kirkland library',exit:'John F. Kennedy Street',
   outside:[-316.76,-54.12],back:[-318.13,-54.95,301.13],inside:[5.9,0],start:[4.09,.78,225,-4]},
  {kind:'hicks',name:'Hicks House',enter:'library from garden',exit:'Hicks garden',
   outside:[-311.062,-39.187],back:[-309.691,-38.361,121.05],inside:[-4.10,10.79],start:[-4.1,9.27,82,-3]}
]
export function houseVisit(T,section,place){
  const button=section.querySelector('#house-door'),rooms=new Map()
  let door=null,entry=null,held=null,pending=null
  const cancel=()=>{held=null;button.style.removeProperty('--hold')}
  function show(next){
    if(door===next)return
    cancel();pending=null
    door=next;button.hidden=!door;button.disabled=false
    if(!door)return
    button.querySelector('small').textContent=door.name
    button.querySelector('strong').textContent=entry?'Exit to '+door.exit:'Enter '+door.enter
  }
  function arrive(d){
    show(null)
    entry=d
    section.classList.toggle('in-house',!!d)
  }
  async function use(){
    if(!door||pending)return
    cancel()
    const d=door
    if(entry){
      const [x,z,heading]=d.back
      arrive(null)
      place(x,z,heading,0)
      return
    }
    if(!rooms.has(d.kind)){
      const request=pending={}
      button.disabled=true
      button.querySelector('strong').textContent='Opening '+d.name+'…'
      try{
        const url=new URL('./kirkland-interiors.js',import.meta.url)
        const {createKirkland}=await import(url.href)
        if(pending!==request)return
        rooms.set(d.kind,createKirkland(T,d.kind))
      }catch(error){
        if(pending===request){
          console.error('Kirkland interior',error)
          pending=null;button.disabled=false
          button.querySelector('strong').textContent='Could not load room · Retry'
        }
        return
      }
    }
    arrive(d)
    rooms.get(d.kind).motion.reset(true)
    place(...d.start)
  }
  button.addEventListener('click',use)
  return {
    get inside(){return !!entry},get near(){return !!door},
    get room(){return rooms.get(entry?.kind)},
    get spot(){
      const [x,z,heading]=entry.back
      return {x,z,y:EYE_HEIGHT,heading:(heading+180)%360,pitch:5,mode:'walk'}
    },
    cancel(){cancel();if(pending)show(null)},
    reset(){arrive(null)},
    key(down,repeat){
      if(!door)return false
      if(!down)cancel()
      else if(!repeat&&!pending)held=performance.now()
      return true
    },
    update(pos,t,onFoot){
      const nearest=onFoot&&Math.abs(pos.y-EYE_HEIGHT)<1.05&&houseDoors.find(d=>{
        if(entry&&entry.kind!==d.kind)return false
        const [x,z]=entry?d.inside:d.outside
        return Math.hypot(pos.x-x,pos.z-z)<(entry?1.14:2.28)
      })
      show(nearest||null)
      if(held!==null){
        const f=Math.max(0,(t-held)/510)
        button.style.setProperty('--hold',Math.min(f,1))
        if(f>=1)use()
      }
    }
  }
}
