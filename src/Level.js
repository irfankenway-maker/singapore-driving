// Ground with two levels (a road on a bridge and what is under it), read from the expressway's files. No drawing here, so the tools use it too.
// K: list of 200 m tiles 'x_y', S: 4 bits for each 0.5 m cell (kind of ground, 8 = raised road), H: two grids of heights every 2 m, raised first
export function levels(K,S,H){
  const T=200,ix=K.map(k=>k.split('_').map(Number)),X0=Math.min(...ix.map(a=>a[0])),Y0=Math.min(...ix.map(a=>a[1])),W=Math.max(...ix.map(a=>a[0]))-X0+1,N=Math.max(...ix.map(a=>a[1]))-Y0+1,G=new Int16Array(W*N).fill(-1);ix.forEach((a,i)=>G[(a[1]-Y0)*W+a[0]-X0]=i);
  const tile=(x,y)=>{const i=Math.floor(x/T)-X0,j=Math.floor(y/T)-Y0;return i<0||j<0||i>=W||j>=N?-1:G[j*W+i]};
  const cell=(t,x,y)=>{const i=Math.min(399,(x-Math.floor(x/T)*T)*2|0),j=Math.min(399,(Math.floor(y/T)*T+T-y)*2|0),k=j*400+i;return S[t*80000+(k>>1)]>>(k&1?4:0)&15};
  const grid=(t,l,x,y)=>{const u=Math.min(99.999,(x-Math.floor(x/T)*T)/2),v=Math.min(99.999,(Math.floor(y/T)*T+T-y)/2),i=u|0,j=v|0,f=u-i,e=v-j,k=(t*2+l)*10201+j*101+i;return((H[k]*(1-f)+H[k+1]*f)*(1-e)+(H[k+101]*(1-f)+H[k+102]*f)*e)/100};
  // the raised road counts if it is the nearer one, or if there is no room for anything under it (the low end of a ramp)
  const top=(yr,h,g)=>h-g<1.6||Math.abs(yr-h)<=Math.abs(yr-g);
  // height of the level nearest to yr: on a bridge or under it (y is north)
  const high=(x,y,yr)=>{const t=tile(x,y);if(t<0)return 0;const g=grid(t,1,x,y);if(!(cell(t,x,y)&8))return g;const h=grid(t,0,x,y);return top(yr,h,g)?h:g};
  // what is there for something standing at height yr: 4 also stands for a wall or an edge that is too high to climb or drop
  const code=(x,y,yr)=>{const t=tile(x,y);if(t<0)return 0;const c=cell(t,x,y),g=grid(t,1,x,y);if(c&8){const h=grid(t,0,x,y);if(top(yr,h,g))return Math.abs(yr-h)>1.3?4:3}return Math.abs(yr-g)>1.3?4:c&7};
  return{tile,high,code}}
