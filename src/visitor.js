import { drawRex } from './arcade.js?v=b7e494af34c7';
export function initVisitor(button, openArcade, reducedMotion) {
    const ctx = button.querySelector('canvas').getContext('2d');
    let timer = 0, steps = 0, reacting = false;
    function draw(stride = 0) {
        ctx.clearRect(0, 0, 76, 56);
        drawRex(ctx, 10, 51, 3, stride);
    }
    function schedule(delay) {
        window.clearTimeout(timer);
        timer = window.setTimeout(()=>{
            if (document.hidden || document.querySelector('dialog[open]')) {
                schedule(7000);
                return;
            }
            display('walk');
        }, delay);
    }
    function display(mode) {
        window.clearTimeout(timer);
        button.style.translate = '';
        button.hidden = false;
        button.dataset.mode = mode;
        draw();
        timer = window.setTimeout(()=>{
            if (button.matches(':focus-within') || document.querySelector('dialog[open]')) {
                button.dataset.mode = 'parked';
            } else button.hidden = true;
            schedule(27000 + Math.random() * 18000);
        }, mode === 'party' ? 6200 : 13500);
    }
    button.addEventListener('animationend', (event)=>{
        if (event.animationName === 'rex-cross' && button.dataset.mode === 'walk') {
            button.dataset.mode = 'parked';
        }
    });
    button.addEventListener('blur', ()=>{
        if (button.dataset.mode === 'parked' && !reacting) {
            button.hidden = true;
            schedule(26000);
        }
    });
    button.onclick = ()=>{
        if (reacting) return;
        reacting = true;
        window.clearTimeout(timer);
        button.style.translate = getComputedStyle(button).translate;
        button.dataset.mode = 'react';
        window.setTimeout(()=>{
            button.dataset.mode = 'parked';
            openArcade();
            reacting = false;
            schedule(40000);
        }, reducedMotion() ? 0 : 220);
    };
    window.setInterval(()=>{
        if (button.hidden || document.hidden || reducedMotion()) return;
        draw(++steps % 2 === 0 ? 1 : -1);
    }, 145);
    schedule(8500);
    return {
        celebrate: ()=>display('party')
    };
}
