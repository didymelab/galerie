/* Le décor : à chaque instant, la carte graphique recompose la vue exacte de la caméra à partir des deux images calculées
   les plus proches, reposées sur les vrais murs de la salle. Aucun saut d'image, donc aucun tremblement au défilement lent. */
window.DECOR = toile => {
  const gl = toile.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  /* murs, plafonds et refends de la salle, en mètres : [x0,y0,z0, x1,y1,z1] */
  const COMMUN = [[-21, 9, 0, 60, 9.4, 8], [-6.9, -3, 5.6, 40, 3.2, 7.4], [-6.9, 7.4, 5.6, 40, 9.4, 7.4], [-6.9, 3.2, 6.05, 40, 7.4, 7.4], [-19.9, 6.43, 4.55, 33, 6.47, 4.585], [7.88, 4.95, 0, 8.32, 9, 8]];
  /* la salle d'entrée : sa verrière dans l'axe, les piliers et le linteau vers la grande galerie, l'îlot et ses trois plaques debout */
  const ENTREE = [[-20.9, -14, 0, -20.5, 9, 8], [-7.12, 4.95, 0, -6.68, 9, 8], [-20.9, -14, 5.6, -16.4, 9.4, 7.4], [-11.2, -14, 5.6, -6.9, 9.4, 7.4], [-16.4, -14, 5.6, -11.2, -13.2, 7.4], [-16.4, 7.9, 5.6, -11.2, 9.4, 7.4], [-16.4, -13.2, 6.45, -11.2, 7.9, 7.4],
    [-7.12, -14, 5.15, -6.68, 9, 7.4], [-7.12, -9.82, 0, -6.68, -9.38, 5.6], [-7.12, -4.92, 0, -6.68, -4.48, 5.6], [-14.68, 7.59, 0, -12.92, 8.21, .1], [-14.76, 7.52, .1, -12.84, 8.28, .68], [-14.8, 7.48, .68, -12.8, 8.32, .72], [-14.42, 7.84, .72, -13.18, 7.866, 1.238]];
  const SALLE = [[18.88, 4.95, 0, 19.32, 9, 8]];
  const FORMATS = {
    ordi: { corniche: [-20.5, 8.84, 4.02, -7.12, 9, 4.1], banc: [3.4, -.6, .37, 5.7, -.08, .46], ilot: [[23.45, 6.62, 0, 26.55, 7.38, .86], [23.65, 6.95, .86, 24.75, 7, 2.498], [25.25, 6.95, .86, 26.35, 7, 2.498]], spots: [-18.125, -16.075, -13.8, -11.525, -9.475, .7, 3.7, 5.4, 12.1, 15.1, 16.8, 24.2, 25.8] },
    tel: { corniche: [-20.5, 8.84, 4.96, -7.12, 9, 5.04], banc: [-.6, 1.2, .37, 1.7, 1.72, .46], ilot: [[23.9, 8.18, 0, 26.1, 8.68, .5], [23.955, 8.4, .5, 24.975, 8.45, 2.618], [25.025, 8.4, .5, 26.045, 8.45, 2.618]], spots: [-15.7, -13.8, -11.9, 90, .7, 3.7, 5.4, 12.1, 15.1, 16.8, 24.465, 25.535, 90] }
  };
  const N = COMMUN.length + ENTREE.length + 2;                      // la carte graphique ne teste que les murs de la salle où l'on est
  const VS = 'attribute vec2 p;varying vec2 e;void main(){e=p;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 e;
uniform sampler2D ia,ib,ic;uniform vec3 ca,cb,cc,cam;uniform vec2 rk,fc;uniform float secours;uniform vec2 demi,ra,rb,rc;uniform float hor,leve,cote,part,oeil;uniform vec3 lum;uniform vec2 spot,regl,fa,fb;uniform float sx[13],lum0;uniform int nb;uniform vec4 foc;uniform vec3 b0[${N}],b1[${N}];
float rail;float touche(vec3 o,vec3 d){rail=0.;float t=d.z<-1e-4?min(-o.z/d.z,60.):60.;vec3 i=1./(d+vec3(1e-6,0.,1e-6));
  for(int k=0;k<${N};k++){if(k>=nb)break;vec3 u=(b0[k]-o)*i,v=(b1[k]-o)*i,m=min(u,v),M=max(u,v);float a=max(m.x,max(m.y,m.z)),z=min(M.x,min(M.y,M.z));if(a<z&&a>.01&&a<t)t=a;}
  /* spots et câbles du rail : ils ont leur propre profondeur, sinon on les voit en double pendant la marche */
  float s=(6.44-o.y)/d.y;if(s>.01&&s<t){vec3 q=o+d*s;if(q.z>4.2&&q.z<6.4){float l=q.x<-6.9?-19.3:q.x<8.1?-5.4:q.x<19.1?9.1:20.1;if(q.z>4.585){if(abs(mod(q.x-l+1.2,2.4)-1.2)<.04&&abs(q.x-18.7)>.1){t=s;rail=1.;}}
    else{float w=1e2;for(int k=0;k<13;k++)w=min(w,abs(q.x-sx[k]));if(w<.3){t=s;rail=1.;}}}}return t;}
/* la caméra peut tourner la tête : r = (cos, sin) de son angle */
vec3 lire(sampler2D s,vec3 c,vec2 r,vec3 P,vec2 f,out float ok){vec3 w=P-c,q=vec3(w.x*r.x-w.y*r.y,w.x*r.y+w.y*r.x,w.z);vec2 u=vec2(.5+q.x/q.y*f.x,hor-q.z/q.y*f.x*f.y);
  vec2 g=smoothstep(vec2(0.),vec2(.05,.09),u)*smoothstep(vec2(0.),vec2(.05,.09),1.-u);ok=g.x*g.y*step(.05,q.y)*step(q.y,touche(c,w/max(q.y,.05))+.04+.012*q.y);return texture2D(s,clamp(u,.0005,.9995)).rgb;}
/* même lecture, sans chercher ce qui est caché : sert au reflet du cadre dans le sol poli */
vec3 lireNu(sampler2D s,vec3 c,vec2 r,vec3 P,vec2 f){vec3 w=P-c;float y=max(w.x*r.y+w.y*r.x,.05);return texture2D(s,clamp(vec2(.5+(w.x*r.x-w.y*r.y)/y*f.x,hor-w.z/y*f.x*f.y),.0005,.9995)).rgb;}
void main(){vec3 d=vec3(e.x*demi.x-cote,1.,e.y*demi.y-leve);d=vec3(d.x*rc.x+rc.y,rc.x-d.x*rc.y,d.z);vec3 P=cam+d*touche(cam,d);float pend=rail;float va,vb;vec3 A=lire(ia,ca,ra,P,fa,va),B=lire(ib,cb,rb,P,fb,vb);
  float wa=(1.-part)*va+1e-4*(1.-part),wb=part*vb+1e-4*part;vec3 c=(A*wa+B*wb)/(wa+wb);
  /* un coin que les deux images ne montrent pas : on le prend dans celle de l'arrêt précédent, plus en arrière, au lieu d'étirer le bord */
  float vu=max(va,vb);if(secours>0.&&vu<1.){float vc;vec3 K=lire(ic,cc,rk,P,fc,vc);c=mix(c,K,vc*(1.-vu));}
  /* le sol sombre de Max reflète son cadre : ce reflet suit l'œil, pas le sol, sinon il se dédouble en croix entre deux images */
  if(P.z<.01&&P.x>8.32&&P.x<18.88&&d.y>.05){float t=(9.-P.y)/d.y,qx=P.x+d.x*t,qz=-d.z*t,bande=(1.-smoothstep(.95,1.7,abs(qx-13.6)))*(1.-smoothstep(3.6,5.,qz)),m=smoothstep(0.,.25,part)*smoothstep(0.,.25,1.-part)*step(.5,va)*step(.5,vb);
    vec3 V=vec3(qx,9.,-qz);c=mix(mix(c,min(A,B),m),mix(lireNu(ia,ca,ra,V,fa),lireNu(ib,cb,rb,V,fb),part),bande);}
  if(pend>0.)P=cam+d*(8.985-cam.y)/d.y;                 // un spot reçoit la même lumière que le mur derrière lui
  float mur=step(.012,P.z),pied=P.y>4.?abs(8.985-P.y):9.;c*=1.-(1.-mur)*(.22*exp(-pied/.08)+.10*exp(-pied/.4));   // ombre de contact au pied des murs
  /* chaque salle a sa lumière : elle baisse quand on la quitte, monte quand on y entre ; un halo chaud chez Max, clair chez Cécile */
  float z=.22+max(0.,4.95-P.y)*.35;c*=mix(lum0,mix(mix(lum.x,lum.y,smoothstep(8.1-z,8.1+z,P.x)),lum.z,smoothstep(19.1-z,19.1+z,P.x)),smoothstep(-6.9-z,-6.9+z,P.x));
  /* salle des maquettes : le spot monte sur l'élément choisi, le reste se met en retrait */
  if(foc.w>0.&&P.x<-6.5){vec2 s=(cam.xz+d.xz*(foc.y-cam.y)/max(d.y,.05)-foc.xz)/vec2(1.35,1.75);float g=exp(-dot(s,s));c*=1.-foc.w*.40*(1.-g);c*=1.+foc.w*g*vec3(.26,.19,.09);}
  vec3 r=P-vec3(2.2,9.,1.8),q=P-vec3(13.6,9.,1.8);c*=(1.+spot.x*vec3(.12,.12,.13)*exp(-dot(r,r)/6.))*(1.+spot.y*vec3(.45,.31,.14)*exp(-dot(q,q)/3.4));
  /* la réglette au-dessus de chaque cadre : une nappe qui descend le long du mur */
  float nappe=exp(-pow((P.z-2.95)/.62,2.))*step(8.2,P.y);c*=1.+nappe*(regl.x*vec3(.46,.41,.32)*exp(-pow((P.x-2.2)/.95,2.))+regl.y*vec3(.95,.66,.34)*exp(-pow((P.x-13.6)/.95,2.)));
  /* l'appel d'œil : un spot chaud ouvre le seuil et le fond de la salle de Max, tout ce qui l'entoure se creuse */
  if(oeil>0.){vec3 s=(P-vec3(13.6,7.4,1.3))/vec3(2.7,3.2,2.6);float chaud=exp(-dot(s,s)),sol=exp(-pow((P.x-13.2)/2.1,2.)-pow((P.y-5.6)/2.6,2.))*step(P.z,.02);
    float clair=dot(c,vec3(.33));c=c*(1.+oeil*chaud*vec3(2.4,1.65,.85)*(1.-.88*smoothstep(.12,.5,clair)))+oeil*(sol*vec3(.19,.118,.052)+chaud*vec3(.026,.016,.007));
    float ecart=acos(clamp(dot(normalize(d),normalize(vec3(13.6,8.95,1.5)-cam)),-1.,1.));c*=1.-oeil*.55*smoothstep(.15,.62,ecart);}
  /* pierre et plâtre clairs : les salles 01 et 03 et celle des maquettes virent du beige chaud au minéral ; les noirs et le laiton ne bougent presque pas */
  float clair_=1.-smoothstep(8.1-z,8.1+z,P.x)*(1.-smoothstep(19.1-z,19.1+z,P.x)),gris=dot(c,vec3(.3,.5,.2)),sat=(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))/max(c.r,.02);
  c=mix(c,mix(c,vec3(gris),.40)*vec3(1.17,1.165,1.155),clair_*smoothstep(.10,.38,gris)*(1.-smoothstep(.42,.60,sat)));
  c=mix(c,.88+.085*(1.-exp((.88-c)/.085)),step(.88,c))*mix(vec3(1.),vec3(1.,.985,.95),smoothstep(.8,.96,c));   // jamais de blanc pur
  gl_FragColor=vec4(c,1.);}`;
  let U, cache, zone = null, format = 'ordi';
  const murs = entree => { if (zone === entree) return; zone = entree; const f = FORMATS[format], l = entree ? [...COMMUN, ...ENTREE, f.corniche, f.banc] : [...COMMUN, ...SALLE, f.banc, ...f.ilot]; gl.uniform3fv(U.b0, l.flatMap(b => b.slice(0, 3))); gl.uniform3fv(U.b1, l.flatMap(b => b.slice(3))); gl.uniform1i(U.nb, l.length); };
  const monter = () => {
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(o)); }
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    U = n => gl.getUniformLocation(pr, n); const u = {}; for (const n of ['ia', 'ib', 'ca', 'cb', 'cam', 'demi', 'ra', 'rb', 'rc', 'fa', 'fb', 'oeil', 'lum0', 'foc', 'ic', 'cc', 'rk', 'fc', 'secours', 'hor', 'leve', 'cote', 'lum', 'spot', 'regl', 'part', 'b0', 'b1', 'sx', 'nb']) u[n] = U(n);
    gl.uniform1i(u.ia, 0); gl.uniform1i(u.ib, 1); gl.uniform1i(u.ic, 3); U = u; cache = new Map(); zone = null; gl.uniform1fv(U.sx, FORMATS[format].spots);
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
    monter, placer: f => { format = f; zone = null; gl.uniform1fv(U.sx, FORMATS[f].spots); }, preparer: im => texture(im),
    peindre({ entree = false, lum0 = 1, foc = [0, 0, 0, 0], K = null, A, B, ca, cb, cam, part, fa, fb, oeil, hor, leve, cote, lum, spot, regl, W, H, F }) {
      murs(entree); const a = texture(A), b = texture(B), k = K && texture(K.im); gl.viewport(0, 0, toile.width, toile.height);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b);
      for (const [n, r, v] of [['ca', 'ra', ca], ['cb', 'rb', cb], ['cam', 'rc', cam]]) { gl.uniform3f(U[n], v[0], v[1], v[2]); gl.uniform2f(U[r], Math.cos(v[3] || 0), Math.sin(v[3] || 0)); } gl.uniform2f(U.demi, W / 2 / F, H / 2 / F);
      gl.uniform1f(U.secours, k ? 1 : 0); if (k) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, k); gl.uniform3f(U.cc, K.c[0], K.c[1], K.c[2]); gl.uniform2f(U.rk, Math.cos(K.c[3] || 0), Math.sin(K.c[3] || 0)); gl.uniform2fv(U.fc, K.f); }
      gl.uniform2fv(U.fa, fa); gl.uniform2fv(U.fb, fb); gl.uniform1f(U.oeil, oeil); gl.uniform1f(U.lum0, lum0); gl.uniform4fv(U.foc, foc); gl.uniform1f(U.hor, hor); gl.uniform1f(U.leve, leve / F); gl.uniform1f(U.cote, cote / F); gl.uniform3fv(U.lum, lum); gl.uniform2fv(U.spot, spot); gl.uniform2fv(U.regl, regl); gl.uniform1f(U.part, part); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
};
