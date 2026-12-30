"use strict";
const pi = Math.PI;
function height(x, z) {
  return 5*z*z*Math.cos(x) - Math.exp(10*x - pi/2);
}
function grid(name, nx, nz, point) {
  const v = [], f = [];
  for (let j = 0; j < nz; ++j) {
    for (let i = 0; i < nx; ++i) {
      v.push(point(i/(nx-1), j/(nz-1)));
      if (i && j) {
        const a = (j-1)*nx + i-1;
        f.push([a, a+nx, a+nx+1], [a, a+nx+1, a+1]);
      }
    }
  }
  return {name, v, f};
}
function surface(n=41, m=129) {
  return grid("horizon", m, n, (u,w) => {
    const x = (2*u-1)*pi, z = (2*w-1)*pi;
    return [x, height(x,z), z];
  });
}
function octahedron() {
  const v=[[1,0,0],[0,0,-1],[-1,0,0],[0,0,1],[0,1,0],[0,-1,0]];
  const f=[];
  for(let i=0;i<4;i++) f.push([4,i,(i+1)%4]);
  for(let i=0;i<4;i++) f.push([5,(i+1)%4,i]);
  return {name:"octahedron",v,f};
}
function tetrahedron() {
  return {name:"tetrahedron",v:[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]],
    f:[[0,2,1],[0,1,3],[0,3,2],[1,2,3]]};
}
function bezier(divisions=20) {
  // Высоты контрольной сетки 4 × 4. Координаты x,z распределены равномерно.
  const h=[[0.4,1.3,1.2,-0.6],[0.2,1.7,-0.2,-1.4],[-1.2,-0.9,1.7,0.2],[-0.5,-0.2,1.2,0.8]];
  const B=t=>[(1-t)**3,3*t*(1-t)**2,3*t*t*(1-t),t**3];
  return grid("bezier",divisions+1,divisions+1,(u,w)=>{
    const bu=B(u),bw=B(w);
    let y=0;
    for(let i=0;i<4;i++)
      for(let j=0;j<4;j++) y+=bu[i]*bw[j]*h[j][i];
    return [2*u-1,y,2*w-1];
  });
}
function cube() {
  return {name:"cube",v:[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
                          [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
    f:[[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]};
}
// Для замкнутой ориентированной сетки строим F-, E- и V-грани.
function refine(mesh) {
  const v=[], f=[], edges=new Map(), links=mesh.v.map(()=>new Map());
  for(const face of mesh.f) {
    const n=face.length, corners=[];
    for(let i=0;i<n;i++) {
      const p=[0,0,0];
      face.forEach((id,j)=>{
        const weight=(i===j?n+5:3+2*Math.cos(2*pi*(i-j)/n))/(4*n);
        for(let k=0;k<3;k++) p[k]+=weight*mesh.v[id][k];
      });
      corners.push(v.length); v.push(p);
    }
    f.push(corners);
    face.forEach((a,i)=>{
      const j=(i+1)%n, b=face[j], c=corners[i], d=corners[j];
      const other=edges.get(b+','+a);
      if(other) {
        const [e,g]=other;
        f.push([d,c,g,e]);
        links[a].set(g,c); links[b].set(d,e);
      } else edges.set(a+','+b,[c,d]);
    });
  }
  for(const ring of links) {
    const first=ring.keys().next().value, face=[];
    let i=first;
    do {face.push(i); i=ring.get(i);} while(i!==first);
    f.push(face);
  }
  return {name:"doo_sabin",v,f};
}
function toOBJ({name, v, f}) {
  const lines = ["o " + name];
  for (const p of v)
    lines.push("v " + p.join(" "));
  for (const face of f) {
    const ids = face.map(i => i + 1);
    lines.push("f " + ids.join(" "));
  }
  return lines.join("\n") + "\n";
}
const models={tetrahedron,octahedron,bezier,doo_sabin:()=>refine(cube()),horizon:surface};
