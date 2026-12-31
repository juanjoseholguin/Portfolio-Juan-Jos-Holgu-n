// Cielo de fondo: una sola noche de atardecer a amanecer, según cuánto se ha bajado
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;uniform vec2 r;uniform float t,s,d;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
vec3 tri(vec3 a,vec3 b,vec3 c,float k){return k<.5?mix(a,b,smoothstep(0.,.5,k)):mix(b,c,smoothstep(.5,1.,k));}
void main(){vec2 u=gl_FragCoord.xy/r;float as=r.x/r.y;vec2 p=vec2(u.x*as,u.y);
vec3 top=tri(vec3(.045,.06,.19),vec3(.012,.02,.075),vec3(.06,.13,.32),s),mid=tri(vec3(.24,.13,.34),vec3(.03,.065,.2),vec3(.27,.25,.47),s),low=tri(vec3(.66,.27,.27),vec3(.07,.16,.36),vec3(.68,.37,.36),s);
vec3 dt=vec3(.55,.73,.93),dm=vec3(.83,.88,.97),dl=vec3(1.,.87,.79);top=mix(top,dt,d);mid=mix(mid,dm,d);low=mix(low,dl,d);
float y=u.y+.05*sin(u.x*2.4+t*.05);vec3 c=mix(low,mid,smoothstep(-.1,.42,y));c=mix(c,top,smoothstep(.38,1.,y));
float nig=(1.-abs(s-.5)*1.5)*(1.-d);vec2 g=p*46.;vec2 id=floor(g);float q=h(id);vec2 o=fract(g)-.5-(vec2(h(id+3.),h(id+7.))-.5)*.6;
c+=vec3(.85,.9,1.)*smoothstep(.16,.0,length(o))*step(.93,q)*(.45+.55*sin(t*1.1+q*90.))*max(nig,.12)*smoothstep(.25,.75,u.y);
for(int i=0;i<3;i++){float f=float(i);vec2 w=vec2(p.x*(1.05+f*.42)+t*(.010+.007*f)+f*9.,p.y*(2.1+f*.5)+s*(1.1+f*.8)+f*4.);float a=fbm(w+.55*fbm(w*1.3+t*.012)),b=fbm(w+vec2(.05,-.13));
float m=smoothstep(.44,.74,a)*smoothstep(1.02-.1*f,.12,u.y);vec3 li=mix(low*1.25+.09,mid*1.7+.08,smoothstep(0.,.7,u.y)),sh=mix(mid*.7,top*.9,u.y);
li=mix(li,vec3(1.),d*.75);sh=mix(sh,vec3(.86,.89,.96),d);c=mix(c,mix(sh,li,smoothstep(-.12,.2,a-b)),m*(.62+.08*f));}
c+=(h(gl_FragCoord.xy+t)-.5)*.014;gl_FragColor=vec4(c,1.);}`;

export async function createSky() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
  const cv = document.createElement('canvas'); cv.className = 'sky'; cv.setAttribute('aria-hidden', 'true'); document.body.prepend(cv);
  root.classList.add('has-sky'); // sin WebGL queda el degradado del CSS
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return;
  const sh = (k, src) => { const o = gl.createShader(k); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  // Se compila en segundo plano: mientras tanto queda el degradado del CSS
  const par = gl.getExtension('KHR_parallel_shader_compile'); while (par && !gl.isContextLost() && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 40));
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('sky', gl.getProgramInfoLog(pr)); return; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['r', 't', 's', 'd'].map((k) => [k, gl.getUniformLocation(pr, k)]));
  const low = () => root.classList.contains('lite'); // las nubes van lento: con gráfica integrada bastan menos píxeles y cuadros
  const size = () => { const k = Math.min(1, (low() ? 420 : 640) / Math.max(innerWidth, innerHeight)); cv.width = Math.round(innerWidth * k); cv.height = Math.round(innerHeight * k); gl.viewport(0, 0, cv.width, cv.height); };
  size(); addEventListener('resize', size);
  const seen = new Set(), io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))), { rootMargin: '60px 0px' });
  document.querySelectorAll('.hero, .lines, .about, .services, .cs, .roulette, .awards, .ask, .contact').forEach((e) => io.observe(e));
  let s = 0, day = root.classList.contains('dark') ? 0 : 1, last = 0, py = -1, pd = -1;
  const draw = (now) => {
    requestAnimationFrame(draw); if (!seen.size || document.hidden || now - last < (low() ? 66 : 40)) return;
    const goal = scrollY / Math.max(1, root.scrollHeight - innerHeight), dg = root.classList.contains('dark') ? 0 : 1; last = now;
    if (still) { if (py === scrollY && pd === dg) return; py = scrollY; pd = dg; s = goal; day = dg; } else { s += (goal - s) * 0.12; day += (dg - day) * 0.1; }
    gl.uniform2f(U.r, cv.width, cv.height); gl.uniform1f(U.t, still ? 20 : now / 1000); gl.uniform1f(U.s, s); gl.uniform1f(U.d, day); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  requestAnimationFrame(draw);
}
