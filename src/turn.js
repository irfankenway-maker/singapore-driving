// How a long vehicle takes a corner: the front goes on a little and swings wide, the back trails and cuts in.
// Used by the map builder (to choose the curve and check it against the kerbs) and by the game (to drive it).
export const bez=(A,a,B,b,p,q,o,side,n=22)=>{const l=Math.hypot(B[0]-A[0],B[1]-A[1]),c1=[A[0]+Math.sin(a)*l*p,A[1]+Math.cos(a)*l*p],c2=[B[0]-Math.sin(b)*l*q,B[1]-Math.cos(b)*l*q],g=[];
  for(let i=0;i<=n;i++){const t=i/n,u=1-t,k=t<.6?o*Math.sin(Math.PI*t/.6)**2:0;g.push([u*u*u*A[0]+3*u*u*t*c1[0]+3*u*t*t*c2[0]+t*t*t*B[0]-side*Math.cos(a)*k,u*u*u*A[1]+3*u*u*t*c1[1]+3*u*t*t*c2[1]+t*t*t*B[1]+side*Math.sin(a)*k])}
  const c=[0];for(let i=1;i<=n;i++)c.push(c[i-1]+Math.hypot(g[i][0]-g[i-1][0],g[i][1]-g[i-1][1]));return{g,c,L:c[n]}};
export const on=(P,s,o={})=>{const c=P.c,g=P.g;let i=1;while(i<c.length-1&&c[i]<s)i++;const t=Math.max(0,Math.min(1,(s-c[i-1])/(c[i]-c[i-1]||1)));o.dx=g[i][0]-g[i-1][0];o.dy=g[i][1]-g[i-1][1];o.x=g[i-1][0]+o.dx*t;o.y=g[i-1][1]+o.dy*t;return o};
