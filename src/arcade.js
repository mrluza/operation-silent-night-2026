import { advance, jump, newRun, track } from './rex.mjs?v=9af8a5415a50';
const sprite = [
    '          RRRRR',
    '         RRRRRRR',
    '       WWRRRRRRR',
    '       WWGGGGGGGG',
    '        GKKPKKPGG',
    '        GKKPKKPGG',
    '        GGGGGGGGG',
    'G      GGGGG',
    'GG   GGGGGGG',
    'GGGGGGGGGGGGGG',
    ' GGGGGGGGG',
    '   GGGGGG',
    '    G  G',
    '    GG GG'
];
const palette = {
    R: '#f46c72',
    W: '#fff0d8',
    G: '#87e6b1',
    K: '#10201a',
    P: '#aa8bff'
};
export function drawRex(ctx, left, floor, scale, stride = 0) {
    sprite.forEach((row, y)=>Array.from(row).forEach((pixel, x)=>{
            if (!palette[pixel]) return;
            const step = y >= 12 ? stride * (x < 6 ? -1 : 1) : 0;
            ctx.fillStyle = palette[pixel];
            ctx.fillRect(left + x * scale, floor - (sprite.length - y) * scale + step, scale, scale);
        }));
}
export function initArcade(dialog) {
    const canvas = dialog.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const button = dialog.querySelector('#rex-jump');
    const status = dialog.querySelector('#rex-status');
    let run = newRun(), playing = false, last = 0, frame = 0;
    function draw() {
        ctx.fillStyle = '#071411';
        ctx.fillRect(0, 0, track.width, track.height);
        ctx.fillStyle = '#799992';
        for(let i = 0; i < 50; i++)ctx.fillRect((i * 103 + 37) % 640, (i * i * 23 + 13) % 146, 1 + i % 3 / 2, 1);
        ctx.strokeStyle = '#315748';
        ctx.beginPath();
        ctx.moveTo(0, track.floor + .5);
        ctx.lineTo(track.width, track.floor + .5);
        ctx.stroke();
        ctx.fillStyle = '#224138';
        for(let i = 0; i < 42; i++)ctx.fillRect((i * 71 + 20) % 640, track.floor + 6 + i % 4 * 5, i % 4 + 2, 1);
        for (const gate of run.gates){
            ctx.fillStyle = '#cc7cff';
            ctx.fillRect(gate.x, track.floor - gate.height, gate.width, gate.height);
            ctx.fillStyle = '#352143';
            ctx.fillRect(gate.x + 4, track.floor - gate.height + 5, gate.width - 8, gate.height - 5);
        }
        const stride = playing && run.y === 0 ? Math.floor(run.time * 12) % 2 ? 2 : 0 : 0;
        drawRex(ctx, track.player, track.floor - run.y, 3, stride);
        ctx.font = 'bold 13px monospace';
        ctx.fillStyle = '#9df6c4';
        ctx.fillText('BALIZA · ' + Math.min(100, Math.floor(run.time / 16 * 100)) + ' %', 18, 23);
    }
    function tick(now) {
        if (!playing) return;
        advance(run, (now - last) / 1000);
        last = now;
        draw();
        if (run.finished) {
            playing = false;
            button.textContent = 'Reintentar';
            status.textContent = run.won ? 'Baliza entregada. REX-26 vuelve al relé.' : 'Relé interrumpido. Puedes volver a intentarlo.';
        } else frame = requestAnimationFrame(tick);
    }
    function act() {
        if (playing) {
            jump(run);
            return;
        }
        run = newRun();
        playing = true;
        last = performance.now();
        draw();
        status.textContent = 'Entrega en curso. Salta los bloques violetas.';
        button.textContent = 'Saltar';
        frame = requestAnimationFrame(tick);
    }
    dialog.addEventListener('keydown', (event)=>{
        if (event.code !== 'Space' || event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        if (!event.repeat) act();
    });
    button.onclick = act;
    canvas.onclick = act;
    dialog.addEventListener('close', ()=>{
        playing = false;
        cancelAnimationFrame(frame);
    });
    return ()=>{
        if (dialog.open) return;
        run = newRun();
        draw();
        status.textContent = 'Lleva la baliza al relé. Pulsa Espacio, toca la pista o usa el botón para saltar.';
        button.textContent = 'Empezar';
        dialog.showModal();
        button.focus();
    };
}
