const RAIZ=(process.env.CIUDAD||process.env.HOME+'/ciudad')+'/';
import fs from 'fs';import {MeshoptEncoder as E} from 'meshoptimizer';await E.ready;
const R=(RAIZ+'out/'),W=process.argv[2]||(RAIZ+'web/pub/');const J=JSON.parse(fs.readFileSync(R+'ciudad.json'));try{J.rotulos=JSON.parse(fs.readFileSync(R+'letreros.json'))}catch{}const partes=[];let o=0;
const pon=b=>{const r=[o,b.length];const p=(4-b.length%4)%4;partes.push(Buffer.from(b),Buffer.alloc(p));o+=b.length+p;return r};
for(const [n,g] of Object.entries(J.grupos)){let v=new Uint8Array(fs.readFileSync(R+n+'.v'));let i=new Uint32Array(new Uint8Array(fs.readFileSync(R+n+'.i')).buffer);
 // unir vertices iguales
 const S=g.paso,m=new Map(),re=new Uint32Array(g.vertices);let c=0;const nv=new Uint8Array(v.length);for(let k=0;k<g.vertices;k++){const s=Buffer.from(v.buffer,k*S,S).toString('latin1');let q=m.get(s);if(q===undefined){q=c++;m.set(s,q);nv.set(v.subarray(k*S,k*S+S),q*S)}re[k]=q}
 for(let k=0;k<i.length;k++)i[k]=re[i[k]];v=nv.slice(0,c*S);
 // ordenar por trozo para cache y descarga
 const sal=new Uint32Array(i.length);for(const t of g.trozos){const sub=i.slice(t[1],t[1]+t[2]);sal.set(sub,t[1])}
 // orden de vertices por primera aparicion
 const ord=new Int32Array(c).fill(-1);let d=0;const v2=new Uint8Array(v.length);for(let k=0;k<sal.length;k++){let q=ord[sal[k]];if(q<0){q=ord[sal[k]]=d++;v2.set(v.subarray(sal[k]*S,sal[k]*S+S),q*S)}sal[k]=q}
 const ev=E.encodeVertexBuffer(v2.slice(0,d*S),d,S),ei=E.encodeIndexBuffer(new Uint8Array(sal.buffer),sal.length,4);g.vertices=d;g.v=pon(ev);g.i=pon(ei);console.log(n,d,'v',sal.length/3,'t',(ev.length/1024|0)+'K',(ei.length/1024|0)+'K')}
const P=new Float32Array(new Uint8Array(fs.readFileSync(R+'plantas.f32')).buffer);J.plantasB=pon(new Uint8Array(P.buffer));J.sondasB=pon(new Uint8Array(fs.readFileSync(R+'sondas.u8')));
const j=Buffer.from(JSON.stringify(J));const cab=Buffer.alloc(8);cab.write('URVC',0);cab.writeUInt32LE(j.length,4);const pj=Buffer.alloc((4-j.length%4)%4,32);fs.writeFileSync(W+'avenida.bin',Buffer.concat([cab,j,pj,...partes]));console.log('avenida.bin',(fs.statSync(W+'avenida.bin').size/1024|0)+'K');
