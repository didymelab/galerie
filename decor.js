/* Le décor : à chaque instant, la carte graphique recompose la vue exacte de la caméra à partir des deux images calculées
   les plus proches, reposées sur les vrais murs de la salle. Aucun saut d'image, donc aucun tremblement au défilement lent. */
window.DECOR = (toile, objets) => {
  const gl = toile.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  /* murs, plafonds et refends de la salle, en mètres : [x0,y0,z0, x1,y1,z1] */
  const BOITES = [[-20, 9, 0, 60, 9.4, 8], [7.88, 4.95, 0, 8.32, 9, 8], [18.88, 4.95, 0, 19.32, 9, 8], [-7, -3, 5.6, 40, 3.2, 7.4], [-7, 7.4, 5.6, 40, 9.4, 7.4], [-7, 3.2, 6.05, 40, 7.4, 7.4],
    [-6.9, -14, 0, -6.5, 9, 8], [-6, 6.43, 4.55, 33, 6.47, 4.585], ...objets];
  const SPOTS = [.7, 3.7, 5.4, 12.1, 15.1, 16.8, 23.38, 24.98, 26.62];     // place des spots sur le rail
  const N = BOITES.length;
  const VS = 'attribute vec2 p;varying vec2 e;void main(){e=p;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 e;
uniform sampler2D ia,ib;uniform vec3 ca,cb,cam;uniform vec2 demi,ra,rb,rc;uniform float f,haut,hor,leve,cote,part;uniform vec3 lum;uniform vec2 spot,file;uniform float sx[9];uniform vec3 b0[${N}],b1[${N}];
float touche(vec3 o,vec3 d){float t=d.z<-1e-4?min(-o.z/d.z,60.):60.;vec3 i=1./(d+vec3(1e-6,0.,1e-6));
  for(int k=0;k<${N};k++){vec3 u=(b0[k]-o)*i,v=(b1[k]-o)*i,m=min(u,v),M=max(u,v);float a=max(m.x,max(m.y,m.z)),z=min(M.x,min(M.y,M.z));if(a<z&&a>.01&&a<t)t=a;}
  /* spots et câbles du rail : ils ont leur propre profondeur, sinon on les voit en double pendant la marche */
  float s=(6.44-o.y)/d.y;if(s>.01&&s<t){vec3 q=o+d*s;if(q.z>4.2&&q.z<6.4){float l=q.x<8.1?-5.4:q.x<19.1?9.1:20.1;if(q.z>4.585){if(abs(mod(q.x-l+1.2,2.4)-1.2)<.014)t=s;}
    else{float w=1e2;for(int k=0;k<9;k++)w=min(w,abs(q.x-sx[k]));if(w<.17)t=s;}}}return t;}
/* la caméra peut tourner la tête : r = (cos, sin) de son angle */
vec3 lire(sampler2D s,vec3 c,vec2 r,vec3 P,out float ok){vec3 w=P-c,q=vec3(w.x*r.x-w.y*r.y,w.x*r.y+w.y*r.x,w.z);vec2 u=vec2(.5+q.x/q.y*f,hor-q.z/q.y*f*haut);
  vec2 g=smoothstep(vec2(0.),vec2(.05,.09),u)*smoothstep(vec2(0.),vec2(.05,.09),1.-u);ok=g.x*g.y*step(.05,q.y)*step(q.y,touche(c,w/max(q.y,.05))+.04+.012*q.y);return texture2D(s,clamp(u,.0005,.9995)).rgb;}
void main(){vec3 d=vec3(e.x*demi.x-cote,1.,e.y*demi.y-leve);d=vec3(d.x*rc.x+rc.y,rc.x-d.x*rc.y,d.z);vec3 P=cam+d*touche(cam,d);float va,vb;vec3 A=lire(ia,ca,ra,P,va),B=lire(ib,cb,rb,P,vb);
  float wa=(1.-part)*va+1e-4*(1.-part),wb=part*vb+1e-4*part;vec3 c=(A*wa+B*wb)/(wa+wb);
  if(abs(P.y-6.44)<.004&&P.z>4.2&&d.y>.05)P=cam+d*(8.985-cam.y)/d.y;                 // un spot reçoit la même lumière que le mur derrière lui
  float mur=step(.012,P.z),pied=P.y>4.?abs(8.985-P.y):9.;c*=1.-(1.-mur)*(.22*exp(-pied/.08)+.10*exp(-pied/.4));   // ombre de contact au pied des murs
  /* chaque salle a sa lumière : elle baisse quand on la quitte, monte quand on y entre ; un halo chaud chez Max, clair chez Cécile */
  float z=.22+max(0.,4.95-P.y)*.35;c*=mix(mix(lum.x,lum.y,smoothstep(8.1-z,8.1+z,P.x)),lum.z,smoothstep(19.1-z,19.1+z,P.x));
  vec3 r=P-vec3(2.2,9.,1.8),q=P-vec3(13.6,9.,1.8);c*=(1.+spot.x*vec3(.12,.12,.13)*exp(-dot(r,r)/6.))*(1.+spot.y*vec3(.45,.31,.14)*exp(-dot(q,q)/3.4));
  /* filé de lumière : une nappe chaude accompagne le retour de Max vers Cécile */
  float n=exp(-pow((P.x-file.x)/2.6,2.))*file.y;c*=1.+n*vec3(1.05,.84,.58);c+=n*vec3(.045,.033,.021)*(P.z<6.?1.:0.);
  c=mix(c,.88+.085*(1.-exp((.88-c)/.085)),step(.88,c))*mix(vec3(1.),vec3(1.,.985,.95),smoothstep(.8,.96,c));   // jamais de blanc pur
  gl_FragColor=vec4(c,1.);}`;
  let U, cache;
  const monter = () => {
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(o)); }
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    U = n => gl.getUniformLocation(pr, n); const u = {}; for (const n of ['ia', 'ib', 'ca', 'cb', 'cam', 'demi', 'ra', 'rb', 'rc', 'f', 'haut', 'hor', 'leve', 'cote', 'lum', 'spot', 'file', 'part', 'b0', 'b1']) u[n] = U(n);
    gl.uniform3fv(U('b0'), BOITES.flatMap(b => b.slice(0, 3))); gl.uniform3fv(U('b1'), BOITES.flatMap(b => b.slice(3)));
    gl.uniform1fv(U('sx'), SPOTS); gl.uniform1i(u.ia, 0); gl.uniform1i(u.ib, 1); U = u; cache = new Map();
  };
  monter();
  const texture = im => {                                  // huit images au plus gardées dans la carte graphique
    let t = cache.get(im); if (t) { cache.delete(im); cache.set(im, t); return t; }
    if (cache.size > 7) { const [k, v] = cache.entries().next().value; cache.delete(k); t = v; } else t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
    cache.set(im, t); return t;
  };
  return {
    monter, placer: o => { BOITES.splice(-o.length, o.length, ...o); gl.uniform3fv(U.b0, BOITES.flatMap(b => b.slice(0, 3))); gl.uniform3fv(U.b1, BOITES.flatMap(b => b.slice(3))); }, preparer: im => texture(im),
    peindre({ A, B, ca, cb, cam, part, f, haut, hor, leve, cote, lum, spot, file, W, H, F }) {
      const a = texture(A), b = texture(B); gl.viewport(0, 0, toile.width, toile.height);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b);
      for (const [n, r, v] of [['ca', 'ra', ca], ['cb', 'rb', cb], ['cam', 'rc', cam]]) { gl.uniform3f(U[n], v[0], v[1], v[2]); gl.uniform2f(U[r], Math.cos(v[3] || 0), Math.sin(v[3] || 0)); } gl.uniform2f(U.demi, W / 2 / F, H / 2 / F);
      gl.uniform1f(U.f, f); gl.uniform1f(U.haut, haut); gl.uniform1f(U.hor, hor); gl.uniform1f(U.leve, leve / F); gl.uniform1f(U.cote, cote / F); gl.uniform3fv(U.lum, lum); gl.uniform2fv(U.spot, spot); gl.uniform2fv(U.file, file); gl.uniform1f(U.part, part); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
};
