const glyphs = '01ABCDEF+*#';
function seeded(seed) {
    return ()=>(seed = 1664525 * seed + 1013904223 >>> 0) / 4294967296;
}
export class PolarScene {
    canvas;
    overlay;
    level = 0;
    reduced = false;
    low = false;
    matrix = false;
    angle = .4;
    drag;
    points = [];
    snow = [];
    star = [];
    last = 0;
    pulse = -10000;
    drawGpu;
    ctx;
    constructor(canvas, overlay){
        this.canvas = canvas;
        this.overlay = overlay;
        this.canvas = canvas;
        this.overlay = overlay;
        this.ctx = overlay.getContext('2d');
        const rand = seeded(1225);
        for(let i = 0; i < 1850; i++){
            const t = rand(), phase = rand() * Math.PI * 2;
            const radius = t * (.62 + .22 * Math.cos(t * Math.PI * 15)) * (.37 + rand() * .63);
            this.points.push({
                x: Math.cos(phase) * radius,
                y: 1.05 - t * 1.77,
                z: Math.sin(phase) * radius,
                tier: Math.min(4, Math.floor((1 - t) * 5)),
                g: Math.floor(rand() * glyphs.length),
                gold: rand() > .96
            });
        }
        for(let i = 0; i < 87; i++){
            const q = rand() * 6.28, r = rand() * .074;
            this.points.push({
                x: Math.sin(q) * r,
                y: -.70 - rand() * .31,
                z: Math.cos(q) * r,
                tier: 0,
                g: i % 2,
                gold: false
            });
        }
        for(let i = 0; i < 126; i++)this.snow.push([
            rand(),
            rand(),
            rand()
        ]);
        for(let i = 0; i < 10; i++){
            const a = i * Math.PI / 5, r = i % 2 ? .083 : .195;
            this.star.push([
                Math.sin(a) * r,
                1.24 + Math.cos(a) * r,
                0
            ]);
        }
        try {
            this.initGpu();
        } catch  {
            canvas.hidden = true;
        }
        canvas.addEventListener('webglcontextlost', (e)=>{
            e.preventDefault();
            this.drawGpu = undefined;
            canvas.hidden = true;
        });
        canvas.addEventListener('webglcontextrestored', ()=>{
            try {
                this.initGpu();
                canvas.hidden = false;
            } catch  {
                canvas.hidden = true;
            }
        });
        const stage = canvas.parentElement;
        stage.addEventListener('pointerdown', (e)=>{
            if (e.target === canvas || e.target === overlay || e.target === stage) {
                this.drag = e.clientX;
                stage.setPointerCapture(e.pointerId);
            }
        });
        stage.addEventListener('pointermove', (e)=>{
            if (this.drag !== undefined) {
                this.angle += (e.clientX - this.drag) * .012;
                this.drag = e.clientX;
            }
        });
        for (const event of [
            'pointercancel',
            'pointerup',
            'lostpointercapture'
        ])stage.addEventListener(event, ()=>{
            this.drag = undefined;
        });
        requestAnimationFrame(this.frame);
    }
    reveal(level) {
        this.level = level;
        this.pulse = performance.now();
    }
    project(x, y, z, cx, cy, scale, a) {
        const depth = z * Math.cos(a) - x * Math.sin(a), side = x * Math.cos(a) + z * Math.sin(a);
        const p = 1 / (1 - depth * .29);
        return [
            cx + side * p * scale,
            cy - (y + depth * .105) * p * scale,
            depth
        ];
    }
    initGpu() {
        const gl = this.canvas.getContext('webgl', {
            alpha: true,
            antialias: false,
            premultipliedAlpha: true
        });
        if (!gl) return;
        const program = gl.createProgram();
        const shader = (kind, source)=>{
            const stage = gl.createShader(kind);
            gl.shaderSource(stage, source);
            gl.compileShader(stage);
            if (!gl.getShaderParameter(stage, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(stage) ?? 'Shader');
            gl.attachShader(program, stage);
            gl.deleteShader(stage);
        };
        shader(gl.VERTEX_SHADER, `attribute vec3 pos; attribute vec3 meta;
      uniform vec2 size; uniform vec2 center; uniform float scale,angle,clock,level,pulse,dpr;
      varying vec3 hue; varying float alpha;
      void main(){
        float d=pos.z*cos(angle)-pos.x*sin(angle);
        float side=pos.x*cos(angle)+pos.z*sin(angle);
        float p=1.0/(1.0-d*.29);
        float wave=max(0.,1.-abs(pos.y-(pulse*2.8-1.))*4.)*step(pulse,.92);
        vec2 xy=center+vec2(side,-(pos.y+d*.105))*p*scale;
        gl_Position=vec4(xy/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
        gl_PointSize=(3.+meta.z*6.+wave*13.)*dpr*p;
        float on=step(meta.x+.5,level);
        hue=mix(vec3(.12,.85,.57),vec3(1.,.71,.32),meta.y);
        alpha=(.16+.28*on+wave*.46)*(.76+.24*sin(clock*2.+meta.z*30.));
      }`);
        shader(gl.FRAGMENT_SHADER, `precision mediump float;
      varying vec3 hue; varying float alpha;
      void main(){float r=length(gl_PointCoord-.5)*2.; float a=(1.-smoothstep(0.,1.,r))*alpha;gl_FragColor=vec4(hue*a,a);}`);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) ?? 'Programa');
        const data = new Float32Array(this.points.flatMap((p)=>[
                p.x,
                p.y,
                p.z,
                p.tier,
                Number(p.gold),
                p.g / glyphs.length
            ]));
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        const uniforms = Object.fromEntries([
            'size',
            'center',
            'scale',
            'angle',
            'clock',
            'level',
            'pulse',
            'dpr'
        ].map((name)=>[
                name,
                gl.getUniformLocation(program, name)
            ]));
        this.drawGpu = (ms)=>{
            const { w, h, cx, cy, scale, angle, dpr } = this.layout(ms);
            gl.viewport(0, 0, this.canvas.width, this.canvas.height);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            if (this.low) return;
            gl.useProgram(program);
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            for (const [attr, bytes] of [
                [
                    'pos',
                    0
                ],
                [
                    'meta',
                    12
                ]
            ]){
                const location = gl.getAttribLocation(program, attr);
                gl.enableVertexAttribArray(location);
                gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, bytes);
            }
            gl.uniform2f(uniforms.size, w, h);
            gl.uniform2f(uniforms.center, cx, cy);
            const values = {
                scale,
                angle,
                clock: this.reduced ? 0 : ms / 1000,
                level: this.level,
                pulse: this.reduced ? 10 : (ms - this.pulse) / 1000,
                dpr
            };
            for (const [key, value] of Object.entries(values))gl.uniform1f(uniforms[key], value);
            gl.drawArrays(gl.POINTS, 0, this.points.length);
        };
    }
    layout(ms) {
        const w = this.overlay.clientWidth, h = this.overlay.clientHeight, mobile = w <= 760;
        const dpr = this.low ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
        const cx = w * (mobile ? .52 : .74), cy = h * (mobile ? .30 : .54);
        const scale = mobile ? Math.min(w * .37, h * .195) : Math.min(h * .34, w * .29);
        const angle = this.angle + (this.reduced ? 0 : ms * .00017);
        return {
            w,
            h,
            cx,
            cy,
            scale,
            angle,
            dpr
        };
    }
    frame = (ms)=>{
        requestAnimationFrame(this.frame);
        if (document.hidden || ms - this.last < (this.low ? 55 : 30)) return;
        this.last = ms;
        const { w, h, cx, cy, scale, angle, dpr } = this.layout(ms);
        if (!w || !h) return;
        for (const surface of [
            this.overlay,
            this.canvas
        ]){
            if (surface.width !== Math.round(w * dpr) || surface.height !== Math.round(h * dpr)) {
                surface.width = Math.round(w * dpr);
                surface.height = Math.round(h * dpr);
            }
        }
        this.drawGpu?.(ms);
        const ctx = this.ctx, time = this.reduced ? 0 : ms / 1000;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.font = '11px ui-monospace, monospace';
        ctx.textAlign = 'center';
        for(let i = 0; i < this.snow.length; i += this.low ? 4 : 1){
            const [sx, sy, s] = this.snow[i], y = (sy + time * (.008 + s * .032)) % 1 * h;
            ctx.fillStyle = i % 13 ? '#a3dbbd58' : '#e4f9e4c0';
            ctx.fillRect((sx * w + Math.sin(time * .5 + sy * 9) * 12) % w, y, s * 1.5 + .45, s * 1.5 + .45);
        }
        if (this.matrix && !this.reduced) {
            ctx.font = '14px monospace';
            for(let i = 0; i < w / 22; i += this.low ? 3 : 1)for(let j = 0; j < 10; j++){
                ctx.fillStyle = 'rgba(85,255,159,' + (.32 - j * .028) + ')';
                ctx.fillText(glyphs[(i + j + Math.floor(time * 14)) % glyphs.length], i * 22 + 12, (time * (56 + i % 8 * 17) + i * 113 - j * 17 + h) % h);
            }
        }
        ctx.strokeStyle = '#74eab236';
        ctx.lineWidth = 1;
        for(let ring = 0; ring < 4; ring++){
            ctx.beginPath();
            ctx.ellipse(cx, cy + scale * 1.072, scale * (.72 + ring * .13), scale * (.10 + ring * .018), 0, 0, Math.PI * 2);
            ctx.stroke();
        }
        const n = this.low ? 450 : 1050;
        for(let i = 0; i < n; i++){
            const p = this.points[i], [x, y, z] = this.project(p.x, p.y, p.z, cx, cy, scale, angle);
            const on = p.tier < this.level;
            const alpha = (on ? .77 : .25) + Math.max(0, z) * .35 + Math.sin(time * 2 + i * 1.7) * .08;
            ctx.font = (p.gold ? '10' : '8') + 'px ui-monospace, monospace';
            ctx.fillStyle = p.gold ? 'rgba(255,204,116,' + (alpha + .17) + ')' : 'rgba(131,255,189,' + alpha + ')';
            ctx.fillText(glyphs[p.g], x, y);
        }
        if (this.level === 5) {
            ctx.strokeStyle = '#edc77c65';
            for(let strand = 0; strand < 3; strand++){
                ctx.beginPath();
                for(let i = 0; i < 28; i++){
                    const t = .11 + i * .03, a = t * 20 + strand * 2.094;
                    const r = t * (.61 + .15 * Math.cos(t * Math.PI * 15));
                    const [x, y] = this.project(Math.sin(a) * r, 1.05 - t * 1.77, Math.cos(a) * r, cx, cy, scale, angle);
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                    if (i % 3 === 0) {
                        ctx.fillStyle = i % 2 ? '#ffe2a5' : '#bbf3cf';
                        ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
                    }
                }
                ctx.stroke();
            }
        }
        const nodes = this.star.map(([x, y, z])=>this.project(x, y, z, cx, cy, scale, angle * .28));
        const [mx, my] = this.project(0, 1.24, 0, cx, cy, scale, angle * .28);
        const glow = ctx.createRadialGradient(mx, my, 1, mx, my, scale * .31);
        glow.addColorStop(0, this.level === 5 ? '#ffda92ab' : '#f4bc664d');
        glow.addColorStop(1, '#f4bc6600');
        ctx.fillStyle = glow;
        ctx.fillRect(mx - scale * .31, my - scale * .31, scale * .62, scale * .62);
        ctx.strokeStyle = this.level === 5 ? '#ffdf9e' : '#ceab72';
        ctx.lineWidth = 1;
        for(let i = 0; i < nodes.length; i++){
            const [x, y] = nodes[i], [nx, ny] = nodes[(i + 1) % nodes.length];
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(nx, ny);
            if (i % 2 === 0) ctx.lineTo(mx, my);
            ctx.stroke();
            ctx.fillStyle = '#ffe9bc';
            ctx.beginPath();
            ctx.arc(x, y, i % 2 ? 1.2 : 2, 0, Math.PI * 2);
            ctx.fill();
        }
        const age = (ms - this.pulse) / 1000;
        if (!this.reduced && age < 1.55 && age >= 0) {
            ctx.strokeStyle = 'rgba(197,255,221,' + .45 * (1 - age / 1.55) + ')';
            for(let i = 0; i < 3; i++){
                const r = scale * (.1 + age + i * .12);
                ctx.beginPath();
                ctx.ellipse(cx, cy + scale * .71, r, r * .23, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
    };
}
