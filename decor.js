/* Le décor : à chaque instant, la carte graphique recompose la vue exacte de la caméra à partir des deux images calculées
   les plus proches, reposées sur les vrais murs de la salle. Aucun saut d'image, donc aucun tremblement au défilement lent. */
window.DECOR = toile => {
  const gl = toile.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  /* murs, plafonds et refends de la salle, en mètres : [x0,y0,z0, x1,y1,z1] */
  const BOITES = [[-20, 0, 0, .55, .42, 8], [3.85, 0, 0, 40, .42, 8], [.55, 0, 3.55, 3.85, .42, 8], [-20, 9, 0, 60, 9.4, 8], [7.88, 4.95, 0, 8.32, 9, 8], [18.88, 4.95, 0, 19.32, 9, 8],
    [-7, .4, 5.6, 40, 3.2, 7.4], [-7, 7.4, 5.6, 40, 9.4, 7.4], [-7, -14, 5.6, -4, .4, 7.4], [4.6, -14, 5.6, 7.4, .4, 7.4], [-6.9, -14, 0, -6.5, 9, 8], [7, -14, 0, 7.4, .4, 8], [-4.6, -4.6, 0, -2.5, -4.05, .45]];
  const N = BOITES.length;
  const VS = 'attribute vec2 p;varying vec2 e;void main(){e=p;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 e;
uniform sampler2D ia,ib;uniform vec3 ca,cb,cam;uniform vec2 demi;uniform float f,haut,hor,leve,part,nuit;uniform vec3 b0[${N}],b1[${N}];
float touche(vec3 o,vec3 d){float t=d.z<-1e-4?min(-o.z/d.z,60.):60.;vec3 i=1./(d+vec3(1e-6,0.,1e-6));
  for(int k=0;k<${N};k++){vec3 u=(b0[k]-o)*i,v=(b1[k]-o)*i,m=min(u,v),M=max(u,v);float a=max(m.x,max(m.y,m.z)),z=min(M.x,min(M.y,M.z));if(a<z&&a>.01&&a<t)t=a;}return t;}
vec3 lire(sampler2D s,vec3 c,vec3 P,out float ok){vec3 q=P-c;vec2 u=vec2(.5+q.x/q.y*f,hor-q.z/q.y*f*haut);
  vec2 g=step(vec2(0.),u)*step(u,vec2(1.));ok=g.x*g.y*step(.05,q.y)*step(q.y,touche(c,vec3(q.x/q.y,1.,q.z/q.y))+.04+.012*q.y);return texture2D(s,clamp(u,.0005,.9995)).rgb;}
void main(){vec3 d=vec3(e.x*demi.x,1.,e.y*demi.y-leve),P=cam+d*touche(cam,d);float va,vb;vec3 A=lire(ia,ca,P,va),B=lire(ib,cb,P,vb);
  float wa=(1.-part)*va+1e-4*(1.-part),wb=part*vb+1e-4*part;vec3 c=(A*wa+B*wb)/(wa+wb);
  float mur=step(.012,P.z),deux=mur*step(4.9,P.y)*step(8.1,P.x)*step(P.x,19.1),trois=mur*step(4.9,P.y)*step(19.1,P.x);
  float ard=step(8.1,P.x)*step(P.x,19.1);vec3 jour=mix(mix(mix(mix(vec3(1.04,1.03,1.03),vec3(.62,.68,.76),ard),GLIN,mur),GBOIS,deux),GPIERRE,trois);
  c*=jour*mix(vec3(1.),mix(vec3(.46,.43,.40),vec3(.74,.73,.72),max(deux,ard*(1.-mur))),nuit);
  float pied=P.y>4.?abs(8.97-P.y):(P.x<.55||P.x>3.85)?abs(P.y):9.;c*=1.-(1.-mur)*(.34*exp(-pied/.10)+.16*exp(-pied/.45));   // ombre de contact au pied des murs
  c=mix(c,.88+.085*(1.-exp((.88-c)/.085)),step(.88,c))*mix(vec3(1.),vec3(1.,.985,.95),smoothstep(.8,.96,c));   // jamais de blanc pur
  gl_FragColor=vec4(c,1.);}`.replace('GLIN', 'vec3(1.10,1.10,1.10)').replace('GBOIS', 'vec3(.72,.80,.90)').replace('GPIERRE', 'vec3(1.12,1.12,1.11)');
  let U, cache;
  const monter = () => {
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(o)); }
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    U = n => gl.getUniformLocation(pr, n); const u = {}; for (const n of ['ia', 'ib', 'ca', 'cb', 'cam', 'demi', 'f', 'haut', 'hor', 'leve', 'part', 'nuit']) u[n] = U(n);
    gl.uniform3fv(U('b0'), BOITES.flatMap(b => b.slice(0, 3))); gl.uniform3fv(U('b1'), BOITES.flatMap(b => b.slice(3)));
    gl.uniform1i(u.ia, 0); gl.uniform1i(u.ib, 1); U = u; cache = new Map();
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
    monter, preparer: im => texture(im),
    peindre({ A, B, ca, cb, cam, part, nuit, f, haut, hor, leve, W, H, F }) {
      const a = texture(A), b = texture(B); gl.viewport(0, 0, toile.width, toile.height);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b);
      gl.uniform3fv(U.ca, ca); gl.uniform3fv(U.cb, cb); gl.uniform3fv(U.cam, cam); gl.uniform2f(U.demi, W / 2 / F, H / 2 / F);
      gl.uniform1f(U.f, f); gl.uniform1f(U.haut, haut); gl.uniform1f(U.hor, hor); gl.uniform1f(U.leve, leve / F); gl.uniform1f(U.part, part); gl.uniform1f(U.nuit, nuit); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
};
