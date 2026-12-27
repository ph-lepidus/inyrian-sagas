'use strict';
/* Motor 3D em WebGL2: matrizes, construtor de malhas, instâncias animadas, sombras, terreno, água e partículas. */
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hex3 = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];

const M4 = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  persp(f, as, n, fr) { const t = 1 / Math.tan(f / 2); return [t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]; },
  ortho(w, h, n, f) { return [1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]; },
  look(e, t, up) {
    const z = norm3([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = norm3(cross3(up, z)), y = cross3(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot3(x, e), -dot3(y, e), -dot3(z, e), 1];
  },
  tr(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; },
  rot(rx, ry, rz) {
    const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
    const X = [1, 0, 0, 0, 0, a, b, 0, 0, -b, a, 0, 0, 0, 0, 1], Y = [c, 0, -d, 0, 0, 1, 0, 0, d, 0, c, 0, 0, 0, 0, 1], Z = [e, f, 0, 0, -f, e, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    return M4.mul(Y, M4.mul(X, Z));
  },
  sc(x, y, z) { return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]; },
  inv(m) {
    const o = new Array(16), [a, b, c, d, e, f, g, h, i, j, k, l, n, p, q, r] = m;
    const A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g, G = i * p - j * n, H = i * q - k * n, I = i * r - l * n, J = j * q - k * p, K = j * r - l * p, L = k * r - l * q;
    const t = 1 / (A * L - B * K + C * J + D * I - E * H + F * G);
    o[0] = (f * L - g * K + h * J) * t; o[1] = (c * K - b * L - d * J) * t; o[2] = (p * F - q * E + r * D) * t; o[3] = (k * E - j * F - l * D) * t;
    o[4] = (g * I - e * L - h * H) * t; o[5] = (a * L - c * I + d * H) * t; o[6] = (q * C - n * F - r * B) * t; o[7] = (i * F - k * C + l * B) * t;
    o[8] = (e * K - f * I + h * G) * t; o[9] = (b * I - a * K - d * G) * t; o[10] = (n * E - p * C + r * A) * t; o[11] = (j * C - i * E - l * A) * t;
    o[12] = (f * H - e * J - g * G) * t; o[13] = (a * J - b * H + c * G) * t; o[14] = (p * B - n * D - q * A) * t; o[15] = (i * D - j * B + k * A) * t; return o;
  },
  pt(m, x, y, z) { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, (m[2] * x + m[6] * y + m[10] * z + m[14]) / w, w]; }
};
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm3 = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/* Construtor de malhas. Materiais: 0 comum, 1 cor do jogador, 2 brilho, 3 metal.
   Partes animadas: 1/2 pernas, 3/4 braços, 5 cabeça, 6/7 asas, 8 cauda, 9 giro, 10 flutua, 12 roda. */
class MB {
  constructor() { this.v = []; this.m = M4.id(); this.p = [0, 0, 0, 0]; this.seed = 7; }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  g(x, y, z, o, fn) {
    if (typeof o === 'function') { fn = o; o = {}; }
    const s = this.m; let m = M4.mul(s, M4.tr(x, y, z));
    if (o.rx || o.ry || o.rz) m = M4.mul(m, M4.rot(o.rx || 0, o.ry || 0, o.rz || 0));
    if (o.s) m = M4.mul(m, M4.sc(o.s, o.s, o.s)); if (o.sx || o.sy || o.sz) m = M4.mul(m, M4.sc(o.sx || 1, o.sy || 1, o.sz || 1));
    this.m = m; fn(this); this.m = s; return this;
  }
  part(n, x, y, z, fn) { const s = this.p; const q = M4.pt(this.m, x, y, z); this.p = [q[0], q[1], q[2], n]; fn(this); this.p = s; return this; }
  tri(a, b, c, na, nb, nc, col) {
    const [h, mt] = Array.isArray(col) ? col : [col, 0], C = hex3(h), k = mt === 1 ? 1 : 0.95 + this.rnd() * 0.1, m = this.m, P = this.p;
    const det = (m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]));
    const it = M4.inv(m), T = [[a, na], [b, nb], [c, nc]]; if (det < 0) T.reverse();
    for (const [p, n] of T) {
      const q = M4.pt(m, p[0], p[1], p[2]), N = norm3([it[0] * n[0] + it[1] * n[1] + it[2] * n[2], it[4] * n[0] + it[5] * n[1] + it[6] * n[2], it[8] * n[0] + it[9] * n[1] + it[10] * n[2]]);
      this.v.push(q[0], q[1], q[2], N[0], N[1], N[2], C[0] * k, C[1] * k, C[2] * k, mt, P[0], P[1], P[2], P[3]);
    }
  }
  face(pts, col) { const n = norm3(cross3([pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]], [pts[2][0] - pts[0][0], pts[2][1] - pts[0][1], pts[2][2] - pts[0][2]])); for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0], pts[i], pts[i + 1], n, n, n, col); return this; }
  two(pts, col, c2) { this.face(pts, col); this.face([...pts].reverse(), c2 || col); return this; }
  /* caixa centrada; tp afina o topo */
  box(w, h, d, x, y, z, col, o) {
    return this.g(x, y, z, o || {}, () => {
      const t = o && o.tp !== undefined ? o.tp : 1, tz = o && o.tz !== undefined ? o.tz : t, a = w / 2, b = h / 2, c = d / 2, A = a * t, C = c * tz;
      const v = [[-a, -b, -c], [a, -b, -c], [a, -b, c], [-a, -b, c], [-A, b, -C], [A, b, -C], [A, b, C], [-A, b, C]];
      for (const f of [[0, 1, 2, 3], [7, 6, 5, 4], [3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]]) this.face(f.map(i => v[i]), col);
    });
  }
  /* sólido de revolução: perfil [[raio, y], ...] de baixo para cima */
  lathe(prof, n, x, y, z, col, o) {
    return this.g(x, y, z, o || {}, () => {
      const fl = o && o.flat, off = o && o.off || 0;
      for (let j = 0; j < prof.length - 1; j++) {
        const [r0, y0] = prof[j], [r1, y1] = prof[j + 1]; if (r0 === 0 && r1 === 0) continue;
        const cl = Array.isArray(col) && Array.isArray(col[0]) ? col[Math.min(j, col.length - 1)] : col, sl = (r0 - r1), sy = (y1 - y0);
        for (let i = 0; i < n; i++) {
          const a = (i + off) / n * TAU, b = (i + 1 + off) / n * TAU, m = (a + b) / 2, N = t => norm3([Math.sin(t) * sy, sl, Math.cos(t) * sy]);
          const na = fl ? N(m) : N(a), nb = fl ? N(m) : N(b), P = (r, yy, t) => [Math.sin(t) * r, yy, Math.cos(t) * r];
          if (r0 > 0) this.tri(P(r0, y0, a), P(r0, y0, b), P(r1, y1, b), na, nb, nb, cl);
          if (r1 > 0) this.tri(P(r0, y0, a), P(r1, y1, b), P(r1, y1, a), na, nb, na, cl);
        }
      }
    });
  }
  cyl(r0, r1, h, n, x, y, z, col, o) { return this.lathe([[0, 0], [r0, 0], [r1, h], [0, h]], n, x, y, z, col, o); }
  cone(r, h, n, x, y, z, col, o) { return this.lathe([[0, 0], [r, 0], [0, h]], n, x, y, z, col, o); }
  sph(r, x, y, z, col, o) { const p = [], k = o && o.k || 5; for (let i = 0; i <= k; i++) { const a = -Math.PI / 2 + Math.PI * i / k; p.push([i === 0 || i === k ? 0 : Math.cos(a) * r, Math.sin(a) * r]); } return this.lathe(p, o && o.n || 7, x, y, z, col, o); }
  /* polígono no plano XY com espessura d */
  ext(pts, d, x, y, z, col, o) {
    return this.g(x, y, z, o || {}, () => {
      let cx = 0, cy = 0, A = 0; const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; cx += a[0] / n; cy += a[1] / n; }
      if (A < 0) pts = [...pts].reverse(); const h = d / 2, bv = o && o.bv ? o.bv : 0;
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        this.face([[cx, cy, h + bv], [a[0], a[1], h], [b[0], b[1], h]], col); this.face([[cx, cy, -h - bv], [b[0], b[1], -h], [a[0], a[1], -h]], col);
        this.face([[a[0], a[1], -h], [b[0], b[1], -h], [b[0], b[1], h], [a[0], a[1], h]], col);
      }
    });
  }
  /* telhado de duas águas ao longo de Z */
  roof(w, h, d, x, y, z, col, c2, o) {
    return this.g(x, y, z, o || {}, () => {
      const a = w / 2, c = d / 2, t = .1;
      this.face([[-a, 0, c], [0, h, c], [0, h, -c], [-a, 0, -c]], col); this.face([[a, 0, -c], [0, h, -c], [0, h, c], [a, 0, c]], col);
      this.face([[-a, 0, c], [a, 0, c], [0, h, c]], c2 || col); this.face([[a, 0, -c], [-a, 0, -c], [0, h, -c]], c2 || col);
      this.face([[-a, 0, -c], [a, 0, -c], [a, 0, c], [-a, 0, c]], c2 || col);
      this.box(t, t, d + .15, 0, h, 0, c2 || col);
    });
  }
  /* tubo curvo por pontos */
  tube(pts, r0, r1, n, col) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], k = pts.length - 1, ra = lerp(r0, r1, i / k), rb = lerp(r0, r1, (i + 1) / k), d = norm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const u = norm3(cross3(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), w = cross3(d, u);
      const P = (c, r, t) => [c[0] + (u[0] * Math.cos(t) + w[0] * Math.sin(t)) * r, c[1] + (u[1] * Math.cos(t) + w[1] * Math.sin(t)) * r, c[2] + (u[2] * Math.cos(t) + w[2] * Math.sin(t)) * r], N = t => [u[0] * Math.cos(t) + w[0] * Math.sin(t), u[1] * Math.cos(t) + w[1] * Math.sin(t), u[2] * Math.cos(t) + w[2] * Math.sin(t)];
      for (let j = 0; j < n; j++) { const s = j / n * TAU, t = (j + 1) / n * TAU; this.tri(P(a, ra, s), P(a, ra, t), P(b, rb, t), N(s), N(t), N(t), col); if (rb > .001) this.tri(P(a, ra, s), P(b, rb, t), P(b, rb, s), N(s), N(t), N(s), col); }
    } return this;
  }
}

/* ---------- shaders ---------- */
const GL_COMMON = `
precision highp float; precision highp sampler2DShadow;
uniform mat4 uVP,uSVP; uniform vec3 uCam,uSun,uSunC,uSky,uGnd,uFogC; uniform vec2 uFogR; uniform float uT,uFowOn,uN,uShOn;
uniform sampler2D uFow; uniform sampler2DShadow uSh; uniform vec4 uLP[8]; uniform vec3 uLC[8];`;
const FS_LIGHT = `
float shadowAt(vec3 w,float nl){ if(uShOn<.5) return 1.; vec4 s=uSVP*vec4(w,1.); vec3 p=s.xyz*.5+.5; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.) return 1.;
 p.z-=.0012+.0022*(1.-nl); float t=1./2048.,r=0.; r+=texture(uSh,p+vec3(-t,-t,0.)*.7);r+=texture(uSh,p+vec3(t,-t,0.)*.7);r+=texture(uSh,p+vec3(-t,t,0.)*.7);r+=texture(uSh,p+vec3(t,t,0.)*.7); return r*.25; }
vec3 lights(vec3 w,vec3 n){ vec3 r=vec3(0.); for(int i=0;i<8;i++){ if(uLP[i].w<=0.) continue; vec3 d=uLP[i].xyz-w; float q=dot(d,d)/(uLP[i].w*uLP[i].w); if(q<1.) r+=uLC[i]*(1.-q)*(1.-q)*(.35+.65*max(0.,dot(n,normalize(d)))); } return r; }
vec3 toLin(vec3 c){ return c*c*(.35+.65*c); }
float fowAt(vec3 w){ return uFowOn<.5?1.:texture(uFow,w.xz/uN).r; }
vec3 finish(vec3 c,vec3 w,float f){ float g=dot(c,vec3(.3,.55,.15)); vec3 dim=mix(vec3(g),c,.45)*.42*vec3(.86,.92,1.1);
 c=mix(vec3(.0012,.0014,.003),mix(dim,c,smoothstep(.5,1.,f)),smoothstep(0.,.5,f));
 float d=length(w-uCam); c=mix(c,uFogC*smoothstep(0.,.5,f),smoothstep(uFogR.x,uFogR.y,d)); c=c*1.1/(1.+c*.42); return pow(clamp(c,0.,1.),vec3(.4545)); }`;

const VS_UNIT = GL_COMMON + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aV;
layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; layout(location=6) in vec4 iC; layout(location=7) in vec4 iD;
uniform int uStyle; uniform float uH; out vec3 vN,vW,vC,vT; out float vM,vF,vA,vY,vG;
mat3 RX(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);} mat3 RY(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);} mat3 RZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0,-s,c,0,0,0,1);}
void main(){ vec3 p=aP,n=aN; float ph=iB.y,wa=iB.z,at=iB.w,s=sin(ph)*wa,o=iD.w; int k=int(aV.w+.5); mat3 R=mat3(1.);
 float sw=at>0.?(at<.4?mix(0.,-1.7,smoothstep(0.,.4,at)):at<.58?mix(-1.7,1.,(at-.4)/.18):mix(1.,0.,smoothstep(.58,1.,at))):0.;
 float ra=at>0.?smoothstep(0.,.3,at)*(1.-smoothstep(.7,1.,at)):0.; float brt=sin(uT*2.1+o);
 if(k==1)R=RX(s*.75); else if(k==2)R=RX(-s*.75);
 else if(k==3){ float a=-s*.5+brt*.03; if(uStyle==1)a-=ra*.55; if(uStyle==2)a-=ra*1.3; if(uStyle==6)a+=sw*.8; R=RX(a);}
 else if(k==4){ float a=s*.5-brt*.03; if(uStyle==0||uStyle==6||uStyle==4)a+=sw; if(uStyle==1){a-=ra*.5;p.z-=ra*.12;} if(uStyle==2)a-=ra*1.2; if(uStyle==7){p.z+=ra*.5;a-=ra*.3;} R=RX(a);}
 else if(k==5)R=RY(sin(uT*.6+o*3.)*.22*(1.-wa))*RX(uStyle==3?-ra*.4:0.);
 else if(k==6)R=RZ(sin(uT*7.+o)*.55+.1); else if(k==7)R=RZ(-sin(uT*7.+o)*.55-.1);
 else if(k==8)R=RY(sin(uT*3.+o)*.28)*RX(s*.12); else if(k==9)R=RY(uT*.9+o); else if(k==10)p.y+=sin(uT*1.7+o)*.12; else if(k==12)R=RX(ph*.8);
 if(k!=0&&k!=10){p=R*(p-aV.xyz)+aV.xyz;n=R*n;}
 if(uStyle!=5){ if(k!=1&&k!=2&&k!=12)p.y+=abs(cos(ph))*.06*wa+brt*.012*p.y; if(uStyle==3)p.z+=ra*.35; else if(at>0.&&k!=1&&k!=2){float L=sw*.12*max(0.,p.y-.7);p.z+=L;} }
 float d=iD.x; if(d>0.){ if(uStyle==5){p.y-=d*uH*1.1;p.x+=sin(p.y*9.+uT*30.)*.06*d;} else {float q=min(1.,d*1.15);q=q*q; mat3 D=RX(-q*1.45);p=D*p;n=D*n;p.y+=q*.18;} }
 vY=aP.y; vec3 w=RY(iA.w)*(p*iB.x)+iA.xyz; vN=RY(iA.w)*n; vW=w; vC=aC.rgb; vM=aC.a; vT=iC.rgb; vF=iC.w; vA=iD.y; vG=iD.z*uH; gl_Position=uVP*vec4(w,1.); }`;
const FS_UNIT = GL_COMMON + FS_LIGHT + `
in vec3 vN,vW,vC,vT; in float vM,vF,vA,vY,vG; out vec4 o; uniform float uGhost;
void main(){ if(vY>vG+.02) discard; vec3 n=normalize(vN),c=vC; float e=0.,sp=0.; int m=int(vM+.5); if(m==1)c=vT*(.55+.6*c.r); if(m==2)e=1.; if(m==3)sp=1.; c=toLin(c);
 vec3 V=normalize(uCam-vW); float nl=max(0.,dot(n,uSun)),f=fowAt(vW); float sh=shadowAt(vW,nl);
 vec3 L=mix(uGnd,uSky,n.y*.5+.5)+uSunC*nl*sh+lights(vW,n); vec3 r=c*L; vec3 h=normalize(V+uSun);
 r+=sp*(uSunC*sh*pow(max(0.,dot(n,h)),24.)*.8+uSky*pow(1.-max(0.,dot(n,V)),3.)*.35); r+=uSky*pow(1.-max(0.,dot(n,V)),3.)*.16;
 if(e>0.)r=c*(1.5+.35*sin(uT*3.+vW.x*2.)); if(vG<90.&&vY>vG-.09)r+=vec3(1.2,.8,.3); r=mix(r,vec3(1.3,1.05,.85),vF*.42);
 r=finish(r,vW,f); if(uGhost>.5)r=mix(r,vT,.55); o=vec4(r,vA); }`;
const FS_DEPTH = GL_COMMON + `in vec3 vN,vW,vC,vT; in float vM,vF,vA,vY,vG; void main(){ if(vY>vG+.02||vA<.5) discard; }`;

const VS_TER = GL_COMMON + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aS; out vec3 vW,vN; out vec4 vS; void main(){vW=aP;vN=aN;vS=aS;gl_Position=uVP*vec4(aP,1.);}`;
const FS_TER = GL_COMMON + FS_LIGHT + `
in vec3 vW,vN; in vec4 vS; out vec4 o; uniform sampler2D uNoise; uniform vec3 uP[7]; uniform vec4 uCirc[4]; uniform vec3 uCircC[4];
void main(){ vec3 n=normalize(vN); vec4 a=texture(uNoise,vW.xz*.031),b=texture(uNoise,vW.xz*.13),c=texture(uNoise,vW.xz*.55);
 float k=a.r*.5+b.g*.35+c.b*.15; vec3 g=mix(toLin(uP[0]),toLin(uP[1]),smoothstep(.36,.62,k)); g*=.82+.36*c.r;
 float rd=smoothstep(.3,.62,vS.x+(b.r-.5)*.55+(c.g-.5)*.35); vec3 dirt=toLin(uP[2])*(.72+.5*c.r)*(.85+.3*b.b); g=mix(g,dirt,rd);
 float fo=smoothstep(.25,.75,vS.y+(b.b-.5)*.5); g=mix(g,toLin(uP[5])*(.65+.7*c.g),fo*.85);
 float sl=1.-n.y; float rk=smoothstep(.16,.34,sl+(c.r-.5)*.14+(b.g-.5)*.08); vec3 rock=toLin(uP[3])*(.5+.8*texture(uNoise,vec2(vW.x+vW.z,vW.y*2.2)*.12).r)*(.75+.5*c.b); g=mix(g,rock,rk);
 float sh=smoothstep(.32,-.12,vW.y+(b.r-.5)*.3); g=mix(g,toLin(uP[4])*(.8+.35*c.r),sh); float sn=smoothstep(3.2,5.2,vW.y+(b.g-.5)*2.)*smoothstep(.5,.75,n.y); g=mix(g,toLin(uP[6])*(.8+.3*c.g),sn);
 n=normalize(n+vec3(b.r-.5,0.,b.g-.5)*.28+vec3(c.g-.5,0.,c.b-.5)*.25); float nl=max(0.,dot(n,uSun)); vec3 r=g*(mix(uGnd,uSky,n.y*.5+.5)+uSunC*nl*shadowAt(vW,nl)+lights(vW,n));
 for(int i=0;i<4;i++){ if(uCirc[i].w<=0.)continue; float d=length(vW.xz-uCirc[i].xz),R=uCirc[i].w; float t=smoothstep(.18,.0,abs(d-R))+.16*step(d,R); r=mix(r,uCircC[i],t*.75);}
 o=vec4(finish(r,vW,fowAt(vW)),1.); }`;
const VS_WAT = GL_COMMON + `layout(location=0) in vec2 aP; uniform float uWY; out vec3 vW; void main(){vW=vec3(aP.x,uWY,aP.y);gl_Position=uVP*vec4(vW,1.);}`;
const FS_WAT = GL_COMMON + FS_LIGHT + `in vec3 vW; out vec4 o; uniform sampler2D uNoise,uHt; uniform vec3 uWA,uWB; uniform float uLava,uWY;
void main(){ float h=texture(uHt,vW.xz/uN).r,d=uWY-h; if(d<-.02)discard; vec2 q=vW.xz; float t=uT; vec4 a=texture(uNoise,q*.07+vec2(t*.012,t*.008)),b=texture(uNoise,q*.16-vec2(t*.02,-t*.013)); vec3 n=normalize(vec3((a.r+b.g-1.)*.55,1.,(a.g+b.r-1.)*.55)); vec3 V=normalize(uCam-vW);
 float dp=smoothstep(.0,1.3,d); vec3 c=mix(toLin(uWA),toLin(uWB),dp); float al=mix(.45,.93,dp); if(uLava>.5){ float cr=smoothstep(.42,.62,a.r*.6+b.b*.5); c=mix(vec3(2.6,.75,.1),vec3(.09,.03,.03),cr); c+=vec3(1.6,.5,.05)*(1.-smoothstep(.0,.35,d)); al=1.; o=vec4(finish(c,vW,fowAt(vW)),al); return; }
 float fr=pow(1.-max(0.,dot(n,V)),4.); vec3 r=c*(uSky+uSunC*.6)+uSky*fr*.9; vec3 H=normalize(V+uSun); r+=uSunC*pow(max(0.,dot(n,H)),140.)*1.6; float fm=smoothstep(.34,.0,d+(b.r-.5)*.35+.08*sin(t*1.3+q.x*.8+q.y*.6)); r=mix(r,vec3(.9,.95,1.)*(uSky+uSunC*.7),fm*.55); o=vec4(finish(r,vW,fowAt(vW)),max(al,fm*.6)); }`;

const VS_FX = GL_COMMON + `layout(location=0) in vec2 aQ; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; layout(location=3) in vec4 i2; layout(location=4) in vec4 i3; uniform vec3 uR,uU; out vec2 q; out vec4 c; out vec4 x; flat out int sp;
void main(){ q=aQ; c=i2; x=i3; sp=int(i1.w+.5); vec3 p=i0.xyz; float s=i0.w; int k=int(i3.z+.5); float cs=cos(i3.x),sn=sin(i3.x); vec2 r=vec2(aQ.x*cs-aQ.y*sn,aQ.x*sn+aQ.y*cs);
 if(k==0)p+=(uR*r.x+uU*r.y)*s; else if(k==1)p+=vec3(r.x,0.,r.y)*s; else if(k==2){ vec3 e=i1.xyz,m=e-p; vec3 sd=normalize(cross(m,uCam-p)); p=mix(p,e,aQ.y*.5+.5)+sd*aQ.x*s; } else p+=uR*aQ.x*s+uU*aQ.y*i1.x;
 gl_Position=uVP*vec4(p,1.); if(k==3||k==4)gl_Position.z=-gl_Position.w*.9; }`;
const FS_FX = `precision highp float; precision highp int; in vec2 q; in vec4 c; in vec4 x; flat in int sp; out vec4 o; uniform float uT; uniform sampler2D uNoise;
void main(){ float r=length(q),a=0.,an=atan(q.y,q.x); vec3 k=c.rgb;
 if(sp==0){a=max(0.,1.-r);a*=a;} else if(sp==1){float n=texture(uNoise,q*.22+x.w).r;a=smoothstep(1.,.35,r+(n-.5)*.9)*.8;k*=.7+.6*n;}
 else if(sp==2){float s=max(0.,1.-abs(q.x)*abs(q.y)*18.-r);a=s*s*1.5;} else if(sp==3){a=smoothstep(.14,.0,abs(r-.86));}
 else if(sp==4){a=smoothstep(.045,.0,abs(r-.94))+smoothstep(.03,.0,abs(r-.7))*.8+smoothstep(.03,.0,abs(r-.42))*.6; float t=fract((an+uT*.4)/6.2832*12.); a+=step(.7,r)*step(r,.94)*smoothstep(.09,.0,abs(t-.5))*.8; vec2 z=abs(mat2(cos(uT*.3),sin(uT*.3),-sin(uT*.3),cos(uT*.3))*q); a+=smoothstep(.03,.0,abs(max(z.x,z.y)-.48))*.7*step(r,.7); a+=.12*step(r,.94);}
 else if(sp==5){float w=1.-abs(q.x);a=w*w;k=mix(k,vec3(1.),w*w*w*.7);} else if(sp==6){ float f=q.x*.5+.5; vec2 b=vec2(1.-abs(q.x),1.-abs(q.y)); if(b.y<.22||b.x<.03){k=vec3(.02);} else if(f>x.w){k=vec3(.1,.08,.08);} else k*=.75+.45*(q.y*.5+.5); a=c.a; o=vec4(k*a,a); return; }
 else if(sp==7){a=1.;} else if(sp==8){float t=smoothstep(.1,.02,abs(r-.88)); a=t*(.75+.25*sin(an*8.+uT*2.))+.1*smoothstep(.88,.3,r)*0.;}
 else if(sp==9){vec2 p=q;p.y=p.y*.5+.5;float n=texture(uNoise,vec2(p.x*.25+x.w,p.y*.3-uT*.55)).r;float w=(1.-p.y)*.75*smoothstep(0.,.18,p.y);a=smoothstep(.0,.35,w-abs(p.x)+(n-.5)*.6*p.y)*(1.-p.y);k=mix(k,vec3(1.,.9,.5),a*.7);}
 else if(sp==10){float t=fract((an+3.1416)/6.2832);a=smoothstep(.25,.0,abs(r-.78)*(2.-t))*smoothstep(.45,.95,t);} else if(sp==11){a=smoothstep(1.,.8,abs(q.x)*1.6+abs(q.y));}
 else if(sp==12){a=smoothstep(1.,.15,r)*.55;} else if(sp==13){float t=an/6.2832+.5;a=step(r,.9)*step(.55,r)*step(t,x.w);}
 a=clamp(a,0.,1.)*c.a; o=vec4(k*a,a*(1.-x.y)); }`;

class Engine {
  constructor(cv) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2'); this.cv = cv; this.meshes = {}; this.batches = new Map(); this.t = 0;
    this.pU = this.prog(VS_UNIT, FS_UNIT); this.pD = this.prog(VS_UNIT, FS_DEPTH); this.pT = this.prog(VS_TER, FS_TER); this.pTD = this.prog(VS_TER, GL_COMMON + 'void main(){}');
    this.pW = this.prog(VS_WAT, FS_WAT); this.pF = this.prog(VS_FX, FS_FX);
    this.env = { uSun: [.5, .75, .3], uSunC: [1.5, 1.35, 1.1], uSky: [.5, .55, .7], uGnd: [.22, .2, .18], uFogC: [.3, .35, .45], uFogR: [60, 130], uN: 128, uFowOn: 1, uShOn: 1 };
    this.svp = M4.id(); this.vp = M4.id(); this.LP = new Float32Array(32); this.LC = new Float32Array(24); this.circ = new Float32Array(16); this.circC = new Float32Array(12);
    // sombra
    this.shT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    this.shF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shT, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // ruído ladrilhável
    const S = 256, d = new Uint8Array(S * S * 4), per = (f, sd) => { const g = new Float32Array(f * f); let s = sd; for (let i = 0; i < f * f; i++) { s = (s * 16807) % 2147483647; g[i] = s / 2147483647; } return (x, y) => { x *= f / S; y *= f / S; const X = x | 0, Y = y | 0, u = sstep(0, 1, x - X), v = sstep(0, 1, y - Y), G = (a, b) => g[(b % f) * f + a % f]; return lerp(lerp(G(X, Y), G(X + 1, Y), u), lerp(G(X, Y + 1), G(X + 1, Y + 1), u), v); }; };
    for (let c = 0; c < 4; c++) { const o = [8, 16, 32, 64, 128].map((f, i) => per(f, 991 * (c + 1) + i * 77 + 3)); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) d[(y * S + x) * 4 + c] = clamp((o[0](x, y) * .4 + o[1](x, y) * .25 + o[2](x, y) * .17 + o[3](x, y) * .11 + o[4](x, y) * .07 - .5) * 1.7 + .5, 0, 1) * 255; }
    this.noise = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.noise); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.fow = gl.createTexture(); this.setFow(new Uint8Array(128 * 128).fill(255), 128);
    // partículas
    this.fxD = new Float32Array(16 * 6000); this.fxN = 0; this.fxV = gl.createVertexArray(); gl.bindVertexArray(this.fxV); const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.fxB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.fxB); gl.bufferData(gl.ARRAY_BUFFER, this.fxD.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(1 + i, 1); } gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\n' + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = [gl.getUniformLocation(p, a.name), a.type]; } return { p, u };
  }
  set(P, o) {
    const gl = this.gl; for (const k in o) { const e = P.u[k]; if (!e) continue; const v = o[k], [l, t] = e;
      if (t === gl.FLOAT) gl.uniform1f(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v); else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v); else gl.uniform1i(l, v); }
  }
  common(P, extra) { this.gl.useProgram(P.p); this.set(P, this.env); this.set(P, { uVP: this.vp, uSVP: this.svp, uCam: this.eye, uT: this.t, uLP: this.LP, uLC: this.LC, uFow: 0, uSh: 1, uNoise: 2, uHt: 3 }); if (extra) this.set(P, extra); }
  setFow(d, n) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.fow); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, d); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); }
  /* malha instanciada */
  mesh(key, mb, style) {
    const gl = this.gl, d = new Float32Array(mb.v); let H = 0, R = 0; for (let i = 0; i < d.length; i += 14) { H = Math.max(H, d[i + 1]); R = Math.max(R, Math.hypot(d[i], d[i + 2])); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 4, 40]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 56, o); });
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(4 + i, 1); } gl.bindVertexArray(null);
    return this.meshes[key] = { key, vao, ib, n: d.length / 14, H, R, style: style || 0, data: new Float32Array(16 * 8), c: 0, sh: true };
  }
  begin() { for (const k in this.meshes) this.meshes[k].c = 0; this.fxN = 0; }
  add(m, x, y, z, yaw, sc, ph, wa, at, col, fl, death, al, prog, seed) {
    if (m.c * 16 >= m.data.length) { const d = new Float32Array(m.data.length * 2); d.set(m.data); m.data = d; } const d = m.data, i = m.c++ * 16;
    d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = yaw; d[i + 4] = sc; d[i + 5] = ph; d[i + 6] = wa; d[i + 7] = at; d[i + 8] = col[0]; d[i + 9] = col[1]; d[i + 10] = col[2]; d[i + 11] = fl; d[i + 12] = death; d[i + 13] = al; d[i + 14] = prog; d[i + 15] = seed;
  }
  /* partícula: orient 0 tela, 1 chão, 2 feixe, 3 barra, 4 tela por cima de tudo */
  fx(x, y, z, s, shape, r, g, b, a, rot, add, or, prm, x2, y2, z2) {
    if (this.fxN >= 6000) return; const d = this.fxD, i = this.fxN++ * 16; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = s; d[i + 4] = x2 || 0; d[i + 5] = y2 || 0; d[i + 6] = z2 || 0; d[i + 7] = shape; d[i + 8] = r; d[i + 9] = g; d[i + 10] = b; d[i + 11] = a; d[i + 12] = rot || 0; d[i + 13] = add || 0; d[i + 14] = or || 0; d[i + 15] = prm || 0;
  }
  terrain(N, pos, nor, spl, hts, water) {
    const gl = this.gl, V = N + 1, d = new Float32Array(V * V * 10); for (let i = 0; i < V * V; i++) { d.set([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], spl[i * 4], spl[i * 4 + 1], 0, 0], i * 10); }
    const ix = new Uint32Array(N * N * 6); let k = 0; for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const a = z * V + x, b = a + 1, c = a + V, e = c + 1; if ((x + z) & 1) ix.set([a, c, b, b, c, e], k); else ix.set([a, c, e, a, e, b], k); k += 6; }
    if (this.ter) { gl.deleteVertexArray(this.ter.vao); gl.deleteBuffer(this.ter.b); gl.deleteBuffer(this.ter.e); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); });
    const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null); this.ter = { vao, b, e, n: ix.length };
    if (!this.ht) this.ht = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.ht); const hc = new Float32Array(N * N); for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) hc[z * N + x] = (hts[z * V + x] + hts[z * V + x + 1] + hts[(z + 1) * V + x] + hts[(z + 1) * V + x + 1]) / 4;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, N, N, 0, gl.RED, gl.FLOAT, hc); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    if (!this.wv) { this.wv = gl.createVertexArray(); gl.bindVertexArray(this.wv); const w = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, w); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, N, N, N, 0, 0, N, N, N, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); }
    this.water = water;
  }
  camera(eye, tgt, fov, as) { this.eye = eye; this.tgt = tgt; this.view = M4.look(eye, tgt, [0, 1, 0]); this.vp = M4.mul(M4.persp(fov, as, .5, 400), this.view); const v = this.view; this.right = [v[0], v[4], v[8]]; this.up = [v[1], v[5], v[9]]; }
  sunCam(c, r) { const s = this.env.uSun, k = r / 1024, R = v => Math.round(v / k) * k; let V = M4.look([c[0] + s[0] * 90, c[1] + s[1] * 90, c[2] + s[2] * 90], c, [0, 1, 0]); V[12] = R(V[12]); V[13] = R(V[13]); this.svp = M4.mul(M4.ortho(r, r, 1, 200), V); }
  bindTex() { const gl = this.gl;[[0, this.fow], [1, this.shT], [2, this.noise], [3, this.ht || this.noise]].forEach(([i, t]) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.activeTexture(gl.TEXTURE4); }
  drawMeshes(P, only) {
    const gl = this.gl; for (const k in this.meshes) { const m = this.meshes[k]; if (!m.c || (only === 1 && !m.sh)) continue; gl.bindVertexArray(m.vao); this.set(P, { uStyle: m.style, uH: m.H }); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.c); }
  }
  upload() { const gl = this.gl; for (const k in this.meshes) { const m = this.meshes[k]; if (!m.c) continue; gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferData(gl.ARRAY_BUFFER, m.data.subarray(0, m.c * 16), gl.DYNAMIC_DRAW); } }
  render(w, h, o = {}) {
    const gl = this.gl; this.upload(); this.bindTex();
    if (this.env.uShOn) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shF); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); const vp = this.vp; this.vp = this.svp; gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); this.common(this.pD); this.drawMeshes(this.pD, 1); gl.disable(gl.POLYGON_OFFSET_FILL); this.vp = vp; this.bindTex(); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); const f = this.env.uFogC; gl.clearColor(...(o.clear || [0, 0, 0]), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (this.ter && !o.noTer) { this.common(this.pT, { uP: this.pal, uCirc: this.circ, uCircC: this.circC }); gl.bindVertexArray(this.ter.vao); gl.drawElements(gl.TRIANGLES, this.ter.n, gl.UNSIGNED_INT, 0); }
    this.common(this.pU, { uGhost: 0 }); this.drawMeshes(this.pU);
    gl.enable(gl.BLEND);
    if (this.ter && !o.noTer && this.water) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); this.common(this.pW, this.water); gl.bindVertexArray(this.wv); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.enable(gl.CULL_FACE); gl.depthMask(true); }
    this.drawFx(); gl.disable(gl.BLEND);
  }
  drawFx() { if (!this.fxN) return; const gl = this.gl; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); this.common(this.pF, { uR: this.right, uU: this.up }); gl.bindVertexArray(this.fxV); gl.bindBuffer(gl.ARRAY_BUFFER, this.fxB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.fxD.subarray(0, this.fxN * 16)); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.fxN); gl.depthMask(true); gl.enable(gl.CULL_FACE); }
  /* retrato animado ou ícone num retângulo da tela (y a partir de baixo) */
  portrait(m, x, y, w, h, col, o = {}) {
    const gl = this.gl, sv = { vp: this.vp, eye: this.eye, view: this.view, right: this.right, up: this.up, env: this.env, LP: this.LP }; for (const k in this.meshes) this.meshes[k].c = 0;
    this.env = { ...this.env, uFowOn: 0, uShOn: 0, uSun: norm3([.55, .6, .75]), uSunC: [1.45, 1.32, 1.12], uSky: [.46, .5, .66], uGnd: [.3, .22, .2], uFogR: [900, 999] }; this.LP = new Float32Array(32);
    const H = m.H * (o.top || 1), full = o.full, sp = full ? Math.max(m.H, m.R * 1.7) : Math.min(m.H, 2.6) * .4, cy = full ? m.H * .46 : (m.head || m.H * .8), d = sp * (full ? 2.15 : 2.5), a = o.ang === undefined ? .45 : o.ang;
    this.camera([Math.sin(a) * d, cy + d * (full ? .42 : .1), Math.cos(a) * d + (full ? 0 : m.hz || 0)], [0, cy, full ? 0 : m.hz || 0], .5, w / h);
    this.add(m, 0, 0, 0, o.yaw || 0, 1, 0, 0, o.at || 0, col, 0, 0, 1, 99, .5); gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferData(gl.ARRAY_BUFFER, m.data.subarray(0, 16), gl.DYNAMIC_DRAW); this.bindTex();
    gl.viewport(x, y, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); gl.clearColor(...(o.bg || [.06, .06, .09]), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.common(this.pU, { uGhost: 0 }); this.drawMeshes(this.pU); gl.disable(gl.SCISSOR_TEST);
    Object.assign(this, sv); m.c = 0;
  }
  icon(m, col, o = {}) {
    const gl = this.gl, S = 128; if (!this.icF) { this.icF = gl.createFramebuffer(); const t = gl.createRenderbuffer(), z = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.icF); gl.bindRenderbuffer(gl.RENDERBUFFER, t); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, S, S); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, t); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, S, S); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.icF); this.portrait(m, 0, 0, S, S, col, o); const px = new Uint8Array(S * S * 4); gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const T = Engine.tmp || (Engine.tmp = document.createElement('canvas')); T.width = T.height = S; const c = T.getContext('2d'), im = c.createImageData(S, S); for (let y = 0; y < S; y++) im.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; c.putImageData(im, 0, 0);
    const O = document.createElement('canvas'); O.width = O.height = 64; const k = O.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(T, 0, 0, 64, 64); return O.toDataURL('image/jpeg', .9);
  }
}
