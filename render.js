// The lighting engine. WebGL 2 draws the stone wall, the view, the glass, the lead and the sunbeams.
// Moving pieces are drawn on a 2D canvas on top (see game.js). Without WebGL 2 a plain 2D picture is used.
const Gfx = (() => {
const VS = `#version 300 es
in vec2 p; out vec2 v; uniform float flip; void main(){ v = vec2(p.x*.5+.5, .5-p.y*.5*flip); gl_Position = vec4(p,0,1); }`;
const HEAD = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform vec2 res, org; uniform float sc, H, top, sx, t, open, intro, par; uniform int world;
uniform sampler2D scene, col, hgt, tex, light;
vec2 board(vec2 u){ return (u*res-org)/sc; }
vec2 gl(vec2 b){ return vec2((b.x-sx+10.)/620., (b.y-top+8.)/460.); }
bool inside(vec2 u){ return all(greaterThan(u,vec2(0)))&&all(lessThan(u,vec2(1))); }
#define tx(s,u) textureLod(s,u,0.)
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
`;
// 1: how much coloured light each point of the window lets in
const LIGHT = HEAD + `void main(){ vec2 b=board(v); o=vec4(0,0,0,1); if(b.x<0.||b.x>600.||b.y<0.||b.y>H) return;
 vec3 s=textureLod(scene,v,3.).rgb; float l=dot(s,vec3(.3,.6,.1)); vec2 g=gl(b); vec3 c=s*(.12+.3*l);
 c*=mix(1.+open*1.2,.3,smoothstep(top+250.,top+520.,b.y));
 if(inside(g)){ vec4 k=tx(col,g); float m=tx(hgt,g).r; vec3 q=pow(k.rgb,vec3(1.7))*(.75+.8*l); c=mix(c,q,k.a); c*=1.-smoothstep(.1,.35,m); }
 o=vec4(c*intro,1); }`;
// 2: beams, smeared away from the sun
const RAYS = HEAD + `uniform vec2 sun; void main(){ vec3 a=vec3(0); float w=1.,s=0.; vec2 d=(sun-v)*.0145; float j=hash(v*res+fract(t)); vec2 u=v+d*j;
 for(int i=0;i<44;i++){ a+=tx(tex,u).rgb*w; s+=w; w*=.965; u+=d; } o=vec4(a/s,1); }`;
const BLUR = HEAD + `uniform vec2 dir; void main(){ vec3 a=tx(tex,v).rgb*.227; for(int i=1;i<5;i++){ float w=i==1?.194:i==2?.121:i==3?.054:.016; a+=(tx(tex,v+dir*float(i)).rgb+tx(tex,v-dir*float(i)).rgb)*w; } o=vec4(a,1); }`;
// 3: the picture
const MAIN = HEAD + `uniform vec4 ball[8], fl[6]; uniform vec3 flc[6]; uniform float fw;
vec3 lamps(vec2 b, vec3 n, float hz){ vec3 a=vec3(0); for(int i=0;i<8;i++) if(ball[i].z>0.){ vec3 d=vec3(ball[i].xy-b,hz); float q=dot(d,d); a+=mix(vec3(1.,.86,.6),vec3(1.,.42,.12),ball[i].w)*ball[i].z*max(0.,dot(n,d)/sqrt(q))*1500./(q+900.); }
 for(int i=0;i<6;i++) if(fl[i].w>0.){ vec3 d=vec3(fl[i].xy-b,hz*2.); float q=dot(d,d); a+=flc[i]*fl[i].w*exp(-fl[i].z*6.)*max(0.,dot(n,d)/sqrt(q))*6000./(q+2500.); } return a; }
vec3 view(vec2 u, float lod){ // the world outside, with its moving parts
 u.x+=par; if(world==0&&u.y>.6){ float k=(u.y-.6); u+=vec2(sin(u.y*190./(1.+k*4.)+t*1.7)*.0022,sin(u.y*120.-t*2.1+u.x*30.)*.0022)*smoothstep(0.,.1,k); }
 vec3 c=textureLod(scene,u,lod).rgb; float as=res.x/res.y;
 if(world==0&&u.y>.61){ float g=noise(vec2(u.x*as*60.,u.y*260.-t*1.5)); c+=vec3(1.,.9,.65)*smoothstep(.83,1.,g)*.5*exp(-abs(u.x-.64)*4.*as); }
 if(world==3){ float x=u.x*as; for(int i=0;i<3;i++){ float f=float(i); float y=.23+f*.07+sin(x*2.3+t*.13+f*2.)*.05+sin(x*5.1-t*.09+f)*.02; float d=y-u.y; float r=.6+.4*sin(x*34.+sin(x*9.+t*.4)*3.+f*5.); c+=mix(vec3(.15,.95,.55),vec3(.75,.3,.55),clamp(d*4.5,0.,1.))*smoothstep(-.012,.01,d)*exp(-max(d,0.)*13.)*r*(.42-.1*f); } }
 if(world==1||world==3) for(int i=0;i<3;i++){ float f=float(i),z=9.+f*7.; vec2 q=vec2(u.x*as,u.y)*z+vec2(sin(t*.35+f*2.)*.5+f*3.,world==3?-t*(.75+.1*f):t*.16); vec2 id=floor(q); float h=hash(id+f*17.); vec2 p=fract(q)-.5-(vec2(h,fract(h*37.))-.5)*.7; if(h>.45) c+=(world==3?vec3(.85,.95,1.):vec3(1.,.95,.6)*.6)*smoothstep(.09-.015*f,.01,length(p))*.75; }
 return c; }
void main(){ vec2 b=board(v), wob=vec2(0);
 for(int i=0;i<6;i++) if(fl[i].w>2.){ vec2 d=b-fl[i].xy; float r=length(d),q=r-fl[i].z*620.; wob-=d/max(r,1.)*exp(-q*q/900.)*max(0.,1.-fl[i].z*1.7)*16.; }
 b+=wob; vec2 u=(b*sc+org)/res; vec3 ray=tx(tex,v).rgb, lt=tx(light,v).rgb, c;
 vec2 e=max(-b,b-vec2(600.,H)); float d=max(e.x,e.y);
 if(d<=0.){ c=view(u,.6); float lum=dot(c,vec3(.3,.6,.1)); c=mix(vec3(lum),c,1.15)*mix(.52,.88,open); c=mix(c,c*c*1.7,.35); c*=1.-.32*smoothstep(H*.45,H,b.y);
  // soft shade under the frame
  float in_=min(min(b.x,600.-b.x),min(b.y*.7,H-b.y)); c*=.45+.55*smoothstep(-4.,26.,in_);
  vec2 g=gl(b); if(inside(g)){ vec4 k=tx(col,g); vec3 m=tx(hgt,g).rgb; float px=1./sc; vec2 ex=vec2(max(1.,px)/620.,0.),ey=vec2(0.,max(1.,px)/460.);
   vec2 gr=vec2(tx(hgt,g+ex).r-tx(hgt,g-ex).r,tx(hgt,g+ey).r-tx(hgt,g-ey).r); float ao=textureLod(hgt,g,3.).r, lit=smoothstep(0.,.25,intro*1.3-g.y*.3);
   if(k.a>.02){ vec2 s=b-vec2(sx,top); vec2 q=s*.055+m.b*61.; float e2=.35; float n0=noise(q)+.45*noise(s*.21+m.b*9.); vec2 rip=vec2(noise(q+vec2(e2,0))+.45*noise((s+vec2(1.4,0))*.21+m.b*9.)-n0,noise(q+vec2(0,e2))+.45*noise((s+vec2(0,1.4))*.21+m.b*9.)-n0);
    vec2 gg=vec2(tx(hgt,g+ex*1.5).g-tx(hgt,g-ex*1.5).g,tx(hgt,g+ey*1.5).g-tx(hgt,g-ey*1.5).g); vec2 nn=rip*1.5+gg*1.8+gr*.9; vec3 N=normalize(vec3(-nn,1.));
    vec3 bg=view(u+nn*vec2(res.y/res.x,1.)*.03,2.2); float bl=dot(bg,vec3(.3,.6,.1)); vec3 kc=pow(k.rgb,vec3(1.35)); vec3 gc=kc*(.34+1.15*bl)*(.78+.45*m.b)+kc*bg*.35; gc*=.88+.3*n0;
    gc=gc/(1.+.42*dot(gc,vec3(.33)))*1.04; gc*=1.-.62*smoothstep(.03,.5,ao); gc+=kc*lamps(b,N,26.)*1.1; vec3 L=normalize(vec3(-.45,-.75,.75)); float sp=pow(max(0.,dot(N,normalize(L+vec3(0,0,1)))),70.); gc+=vec3(1.,.97,.9)*sp*.42; gc*=mix(.12,1.,lit);
    c=mix(c,gc,k.a); }
   float ld=smoothstep(.12,.3,m.r); if(ld>0.){ vec3 N=normalize(vec3(-gr*2.6,.8)); vec3 base=mix(vec3(.085,.092,.1),vec3(.3,.33,.35),smoothstep(.93,.99,m.g)); base*=.75+.5*noise(b*.5); vec3 L=normalize(vec3(-.4,-.8,.7)); vec3 mc=base*(.45+1.3*max(0.,dot(N,L))); mc+=vec3(.75,.78,.8)*pow(max(0.,dot(N,normalize(L+vec3(0,0,1)))),24.)*.38; mc+=(base*2.5+.05)*lamps(b,N,22.)*.8; c=mix(c,mc*mix(.3,1.,lit),ld); }
   else if(k.a<.02) c*=1.-.35*smoothstep(.02,.4,ao); }
  c+=ray*mix(.3,.72,smoothstep(top+260.,top+560.,b.y))+lamps(b,vec3(0,0,1),60.)*.1;
 } else { // carved frame, then stone wall
  vec3 lamp=lamps(b,vec3(0,0,1),40.)*.3; vec2 cb=clamp(b,vec2(8.),vec2(592.,H-8.)); vec3 near=tx(light,(cb*sc+org)/res).rgb;
  if(d<fw){ float x=d/fw, sl=cos(x*6.283*1.5)*.8*(1.-x*.3); vec2 dir=e.x>e.y?vec2(sign(b.x-300.),0.):vec2(0.,sign(b.y-H*.5)); vec3 N=normalize(vec3(dir*sl,.8)); float gn=noise(dir.x!=0.?b*vec2(.9,.05):b*vec2(.05,.9)); vec3 base=mix(vec3(.3,.17,.09),vec3(.46,.28,.14),gn); c=base*(.3+.8*max(0.,dot(N,normalize(vec3(-.3,-.8,.7))))+near*1.8*max(0.,.35-dot(N.xy,dir)));
   float br=smoothstep(.16,.1,abs(x-.13)); c=mix(c,vec3(.95,.68,.27)*(.35+.9*max(0.,dot(N,normalize(vec3(-.3,-.8,.7))))+near),br); c+=lamp*.6; c*=smoothstep(1.08,.9,x)*.7+.3; }
  else { vec2 q=b/vec2(148.,74.); q.x+=mod(floor(q.y),2.)*.5; vec2 id=floor(q),f=fract(q); vec2 ed=min(f,1.-f)*vec2(148.,74.); float jt=smoothstep(1.,5.5,min(ed.x,ed.y)+noise(b*.12)*2.-.8); float n=noise(b*.045+id*7.)*.6+noise(b*.17)*.3+noise(b*.7)*.18; float n2=noise(b*.045+id*7.+vec2(.1,.1))*.6+noise(b*.17+.35)*.3+noise(b*.7+.9)*.18;
   vec3 st=world==0?vec3(.4,.36,.31):world==1?vec3(.38,.38,.31):world==2?vec3(.38,.29,.27):vec3(.27,.32,.36); vec3 base=st*(.62+.4*hash(id))*(.55+.75*n)*mix(.3,1.,jt); base*=1.+(n-n2)*2.6;
   float sh=exp(-(d-fw)*.011); c=base*(.42+.42*(1.-v.y))+base*near*2.2*sh+base*ray*3.6; c*=.45+.55*smoothstep(0.,22.,d-fw); c+=base*lamp*2.; }
 }
 c+=lt*lt*.2; c*=1.-.3*pow(length((v-.5)*vec2(1.,.9))*1.25,3.); c=c*(1.+c*.12)/(1.+c*.33)*1.16; c+=(hash(v*res+fract(t)*91.)-.5)*.016; o=vec4(c,1.); }`;

let gl, P = {}, T = {}, F = {}, cv, ok = false, W = 1, Hh = 1, q = 1, lw, lh, paneScale = 1, cA, cB, slow = 0;
const cache = {};
function prog(fs) {
  const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } return { p, u };
}
const mk = (min, mag) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
function init(canvas) {
  cv = canvas; try {
    gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return false;
    P = { light: prog(LIGHT), rays: prog(RAYS), blur: prog(BLUR), main: prog(MAIN) };
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['scene', 'col', 'hgt']) T[k] = mk(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); for (const k of ['l0', 'l1', 'r0', 'r1']) { T[k] = mk(gl.LINEAR, gl.LINEAR); F[k] = gl.createFramebuffer(); } ok = true;
  } catch (e) { console.warn('Plain graphics:', e.message); ok = false; } return ok;
}
function up(t, c) { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); }
function size(w, h, dpr, sc) {
  W = w; Hh = h; for (const k in cache) delete cache[k]; if (!ok) return; cv.width = Math.round(w * dpr * q); cv.height = Math.round(h * dpr * q); lw = Math.max(96, Math.round(w / 3)); lh = Math.max(96, Math.round(h / 3)); if (lw > 420) { lh = Math.round(lh * 420 / lw); lw = 420; }
  for (const k in F) { gl.bindTexture(gl.TEXTURE_2D, T[k]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, lw, lh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, F[k]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T[k], 0); } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  paneScale = Math.min(1.8, Math.max(1, sc * dpr)); for (const k of [0, 1]) { const c = document.createElement('canvas'); c.width = 620 * paneScale | 0; c.height = 460 * paneScale | 0; k ? cB = c : cA = c; }
}
function scene(world) {
  let c = cache[world]; if (!c) { c = cache[world] = document.createElement('canvas'); const k = Math.min(1.6, 1100 / Hh, 1700 / W); c.width = W * k; c.height = Hh * k; paintScene(c.getContext('2d'), c.width, c.height, world); } if (ok) up(T.scene, c); return c;
}
const path = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
function motif(c, p) { // firework and prism pictures inside their panes
  if (p.k === '*') { for (const [n, l, k, w] of [[12, 15, '#ffd23c', 3], [12, 9, '#fff7cf', 3]]) { c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < n; i++) { const a = i * 6.283 / n; c.moveTo(p.mx, p.my); c.lineTo(p.mx + Math.cos(a) * l * (i % 2 ? .7 : 1), p.my + Math.sin(a) * l * (i % 2 ? .7 : 1)); } c.stroke(); } }
  if (p.k === '@') ['#e0243f', '#ffc928', '#22a05a', '#2560d8'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.moveTo(p.mx, p.my - 14); c.lineTo(p.mx - 18 + i * 9, p.my + 13); c.lineTo(p.mx - 9 + i * 9, p.my + 13); c.fill(); });
}
function panes(S, GLASS) {
  if (!ok) return; const a = cA.getContext('2d'), b = cB.getContext('2d'), z = paneScale; for (const c of [a, b]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cA.width, cA.height); c.setTransform(z, 0, 0, z, 10 * z, 8 * z); c.lineJoin = 'round'; }
  b.fillStyle = '#000'; b.fillRect(-10, -8, 620, 460);
  for (const p of S.cells) {
    const sd = ((p.x * 73 + p.y * 151 + 40) % 255); path(a, p.p); a.fillStyle = GLASS[p.k]; a.fill(); motif(a, p); path(b, p.p);
    if (p.k === '#') { const x = p.x * 50, y = p.y * 36; for (let i = 0; i < 6; i++) { b.fillStyle = `rgb(${90 + i * 28},255,${sd})`; b.fillRect(x + i, y + i, p.w - i * 2, 36 - i * 2); } for (const u of [11, p.w - 11]) for (let i = 0; i < 4; i++) { b.fillStyle = `rgb(${120 + i * 40},255,${sd})`; b.beginPath(); b.arc(x + u, y + 18, 5 - i, 0, 7); b.fill(); } continue; }
    b.fillStyle = `rgb(0,100,${sd})`; b.fill(); if (p.thick) for (let i = 0; i < 7; i++) { b.fillStyle = `rgb(0,${100 + (i % 2 ? 20 : 95) + i * 6},${sd})`; b.beginPath(); b.arc(p.mx, p.my, 14 - i * 2, 0, 7); b.fill(); }
    if (p.thick && p.hp === 1) { b.lineWidth = 1.4; b.strokeStyle = `rgb(85,0,${sd})`; b.beginPath(); for (let i = 0; i < 7; i++) { const t = i * .9 + sd; b.moveTo(p.mx, p.my); b.lineTo(p.mx + Math.cos(t) * 10, p.my + Math.sin(t) * 8); b.lineTo(p.mx + Math.cos(t + .35) * 23, p.my + Math.sin(t + .35) * 17); } b.stroke(); }
  }
  for (let i = 0; i < 5; i++) { b.lineWidth = 7.6 - i * 1.5; b.strokeStyle = `rgb(${70 + i * 42},100,120)`; b.beginPath(); for (const p of S.cells) if (p.k !== '#') { p.p.forEach(([x, y], j) => j ? b.lineTo(x, y) : b.moveTo(x, y)); b.closePath(); } b.stroke(); }
  up(T.col, cA); up(T.hgt, cB);
}
const SUN = [[.58, -.25], [.36, -.25], [.4, -.22], [.68, -.25]];
function run(P_, S, g, dst, tex, extra) {
  const { p, u } = P_, U = (n, f, ...a) => u[n] && gl[f](u[n], ...a); gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? F[dst] : null); gl.viewport(0, 0, dst ? lw : cv.width, dst ? lh : cv.height);
  U('flip', 'uniform1f', dst ? -1 : 1); // off-screen pictures are stored top row first, like the canvases
  U('res', 'uniform2f', W, Hh); U('org', 'uniform2f', g.ox, g.oy); U('sc', 'uniform1f', g.scale); U('H', 'uniform1f', g.H); U('top', 'uniform1f', S.top); U('sx', 'uniform1f', S.sx); U('t', 'uniform1f', g.time % 1000); U('open', 'uniform1f', 1 - S.left / S.total); U('intro', 'uniform1f', g.intro); U('par', 'uniform1f', g.par); U('world', 'uniform1i', S.lv.world);
  [['scene', T.scene], ['col', T.col], ['hgt', T.hgt], ['tex', tex], ['light', T.l1]].forEach(([n, t], i) => { if (!u[n]) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[n], i); }); gl.activeTexture(gl.TEXTURE0); extra && extra(U); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
const ba = new Float32Array(32), fa = new Float32Array(24), fc = new Float32Array(18);
function draw(S, g) {
  if (!ok || gl.isContextLost()) return;
  run(P.light, S, g, 'l0', null); run(P.blur, S, g, 'r1', T.l0, U => U('dir', 'uniform2f', 2.2 / lw, 0)); run(P.blur, S, g, 'l1', T.r1, U => U('dir', 'uniform2f', 0, 2.2 / lh));
  run(P.rays, S, g, 'r0', T.l0, U => U('sun', 'uniform2f', ...SUN[S.lv.world])); run(P.blur, S, g, 'r1', T.r0, U => U('dir', 'uniform2f', 1 / lw, 0)); run(P.blur, S, g, 'r0', T.r1, U => U('dir', 'uniform2f', 0, 1 / lh));
  ba.fill(0); S.balls.slice(0, 8).forEach((b, i) => ba.set([b.x, b.y, 1, S.eff.fire ? 1 : 0], i * 4)); fa.fill(0); (S.flash || []).slice(-6).forEach((f, i) => { fa.set([f.x, f.y, f.t, f.p], i * 4); fc.set(f.c, i * 3); });
  run(P.main, S, g, null, T.r0, U => { U('ball', 'uniform4fv', ba); U('fl', 'uniform4fv', fa); U('flc', 'uniform3fv', fc); U('fw', 'uniform1f', g.fw); });
}
// drop the picture resolution if the device can't keep up
function pace(ms, resize) { if (!ok || ms > 200) return; slow = slow * .97 + (ms > 21 ? 1 : 0) * .03; if (slow > .6 && q > .5) { q = Math.max(.5, q - .2); slow = 0; resize(); } }
return { init, size, scene, panes, draw, pace, path, motif, get ok() { return ok; }, get q() { return q; } };
})();
