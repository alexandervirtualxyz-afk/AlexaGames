export const W=360,H=520,R=5
export const limit=c=>c.par+4
// Original courses, all in world coordinates. Sand slows, water costs one stroke.
export const courses=[
 {name:'Prado de los Wafles',par:2,tee:[180,447],cup:[180,75],walls:[],sand:[],water:[],trees:[[52,110],[305,245]]},
 {name:'Sendero de tréboles',par:3,tee:[75,440],cup:[285,87],walls:[[108,230,144,19]],sand:[[230,318,69,76]],water:[],trees:[[48,143],[300,205]]},
 {name:'Lago de miel',par:3,tee:[180,446],cup:[180,77],walls:[],sand:[[35,180,62,94]],water:[[89,220,183,82]],trees:[[309,95],[48,380]]},
 {name:'Jardín de piedra',par:3,tee:[52,445],cup:[309,68],walls:[[15,330,235,18],[110,164,235,18]],sand:[],water:[],trees:[[300,360],[58,98]]},
 {name:'Dunas de Kokiri',par:3,tee:[290,449],cup:[70,75],walls:[[126,241,170,18]],sand:[[30,305,102,75],[195,90,112,101]],water:[],trees:[[48,218],[315,281]]},
 {name:'Puente del arroyo',par:4,tee:[180,450],cup:[180,69],walls:[],sand:[[32,87,65,75]],water:[[15,230,128,78],[217,230,128,78]],trees:[[300,391],[57,385]]},
 {name:'Bosque de setas',par:4,tee:[65,449],cup:[300,83],walls:[[83,350,220,18],[15,205,190,18]],sand:[[244,205,76,95]],water:[],trees:[[53,284],[309,154],[250,412]]},
 {name:'Isla esmeralda',par:4,tee:[180,450],cup:[180,70],walls:[[96,344,165,18]],sand:[[30,110,76,55]],water:[[15,185,110,104],[235,185,110,104]],trees:[[306,325],[55,430]]},
 {name:'Gran final MSA',par:4,tee:[55,447],cup:[306,70],walls:[[15,330,250,18],[95,170,250,18]],sand:[[245,365,84,67]],water:[[15,232,130,55]],trees:[[307,114],[53,111]]}
]
export const totalPar=courses.reduce((s,c)=>s+c.par,0)
export function contains(x,y,a){return x>=a[0]&&x<=a[0]+a[2]&&y>=a[1]&&y<=a[1]+a[3]}
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function newBall(c){return {x:c.tee[0],y:c.tee[1],vx:0,vy:0,strokes:0,origin:[...c.tee],moving:false,result:null}}
export function hit(b,dx,dy){if(b.moving||b.result)return false;const d=Math.hypot(dx,dy);if(d<5)return false;const v=Math.min(d,100)*.115;b.vx=dx/d*v;b.vy=dy/d*v;b.origin=[b.x,b.y];b.moving=true;b.strokes++;return true}
export function step(b,c){
 if(!b.moving||b.result)return null
 // fixed 120 Hz substeps; maximum travel per step < wall thickness.
 const px=b.x,py=b.y; b.x+=b.vx*.5;b.y+=b.vy*.5
 if(b.x<15+R||b.x>W-15-R){b.x=clamp(b.x,15+R,W-15-R);b.vx*=-.74}
 if(b.y<15+R||b.y>H-15-R){b.y=clamp(b.y,15+R,H-15-R);b.vy*=-.74}
 for(const [x,y,w,h] of c.walls){
  if(b.x+R>x&&b.x-R<x+w&&b.y+R>y&&b.y-R<y+h){
   if(px+R<=x||px-R>=x+w){b.x=px;b.vx*=-.76}
   else if(py+R<=y||py-R>=y+h){b.y=py;b.vy*=-.76}
   else {b.x=px;b.y=py;b.vx*=-.65;b.vy*=-.65}
  }
 }
 for(const [x,y] of c.trees){const dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy),r=17+R;if(d<r&&d>0){const nx=dx/d,ny=dy/d;b.x=x+nx*r;b.y=y+ny*r;const dot=b.vx*nx+b.vy*ny;if(dot<0){b.vx-=1.7*dot*nx;b.vy-=1.7*dot*ny}}}
 if(c.water.some(a=>contains(b.x,b.y,a))){b.x=b.origin[0];b.y=b.origin[1];b.strokes=Math.min(limit(c),b.strokes+1);b.vx=b.vy=0;b.moving=false;if(b.strokes>=limit(c))b.result='limit';return b.result||'water'}
 const speed=Math.hypot(b.vx,b.vy);
 if(Math.hypot(b.x-c.cup[0],b.y-c.cup[1])<10&&speed<5.5){[b.x,b.y]=c.cup;b.vx=b.vy=0;b.moving=false;b.result='hole';return 'hole'}
 const friction=c.sand.some(a=>contains(b.x,b.y,a)) ? .972 : .9935;b.vx*=friction;b.vy*=friction
 if(Math.hypot(b.vx,b.vy)<.105){b.vx=b.vy=0;b.moving=false;if(b.strokes>=limit(c))b.result='limit';return b.result||'stop'}
 return null
}
export function classify(rows){const strokes=rows.reduce((s,r)=>s+r.strokes,0),points=rows.reduce((s,r)=>s+(r.done?Math.max(1,100+(r.par-r.strokes)*20):0),0);const holes=rows.filter(r=>r.done).length
 const tier=points>=1000?'perfecto':points>=900?'oro':points>=700?'plata':points>=450?'cobre':'consuelo'
 return {strokes,points,holes,tier}}
