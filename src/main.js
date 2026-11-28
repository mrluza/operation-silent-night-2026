import { buildLabel } from './build-info.mjs?v=9af8a5415a50';
import { initVisitor } from './visitor.js?v=9af8a5415a50';
import { initArcade } from './arcade.js?v=9af8a5415a50';
import { boot, challenges, command, commandName, greeting, isRexCommand, messages, verify } from './mission.mjs?v=9af8a5415a50';
import { PolarScene } from './scene.js?v=9af8a5415a50';
import { Sound } from './audio.js?v=9af8a5415a50';
const resource = (file)=>typeof embeddedAssets !== 'undefined' && embeddedAssets ? embeddedAssets[file] : './recursos/' + file;
const el = (id)=>document.getElementById(id);
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const settings = {
    motion: motionPreference.matches,
    low: false
};
const scene = new PolarScene(el('scene'), el('rain'));
const sound = new Sound();
const openArcade = initArcade(el('rex-arcade'));
const visitor = initVisitor(el("rex-visitor"), openArcade, ()=>settings.motion);
const progressKey = "silent-night.progress";
let savedProgress = 0;
try {
    const value = Number(localStorage.getItem(progressKey));
    if (Number.isInteger(value) && value >= 0 && value <= challenges.length) savedProgress = value;
} catch  {}
el("shell-build").textContent = buildLabel;
let progress = savedProgress, selected = 0, hintIndex = 0, intro = false, sequence = 0;
const feedback = el('feedback');
const input = el('response');
const operation = el('operation');
const difficulty = el('difficulty');
const log = el('log');
if (progress) {
    scene.reveal(progress);
    el('count').textContent = String(progress).padStart(2, '0') + ' / 05 FRAGMENTOS';
    el('signal').textContent = progress === 5 ? 'TRANSMISIÓN RESTAURADA' : 'PROGRESO GUARDADO';
    el('start').textContent = 'Continuar operación ↗';
}
function moveTo(target) {
    target.focus({
        preventScroll: true
    });
    target.scrollIntoView({
        behavior: settings.motion ? 'auto' : 'smooth',
        block: 'start'
    });
}
function updateSettings() {
    el('motion').setAttribute('aria-pressed', String(settings.motion));
    el('low').setAttribute('aria-pressed', String(settings.low));
    document.documentElement.classList.toggle('reduce', settings.motion);
    scene.reduced = settings.motion;
    scene.low = settings.low;
}
updateSettings();
motionPreference.addEventListener('change', (event)=>{
    settings.motion = event.matches;
    updateSettings();
});
el('motion').onclick = ()=>{
    settings.motion = !settings.motion;
    updateSettings();
};
el('low').onclick = ()=>{
    settings.low = !settings.low;
    updateSettings();
};
el('sound').onclick = async ()=>{
    const button = el('sound');
    button.disabled = true;
    try {
        await sound.toggle();
        button.setAttribute('aria-pressed', String(sound.active));
        button.textContent = sound.active ? 'Sonido activo' : 'Sonido';
    } catch  {
        button.textContent = 'Sonido no disponible';
    } finally{
        button.disabled = false;
    }
};
el('left').onclick = ()=>{
    scene.angle -= .39;
};
el('right').onclick = ()=>{
    scene.angle += .39;
};
function addPostal() {
    const wrap = document.createElement('div');
    const image = new Image();
    image.src = resource('postal.png');
    image.alt = 'Postal polar con un bosque nevado y una estrella ámbar';
    const show = document.createElement('button');
    show.type = 'button';
    show.textContent = 'Inspeccionar valores RGB';
    const values = document.createElement('pre');
    values.hidden = true;
    show.onclick = async ()=>{
        if (!values.hidden) {
            values.hidden = true;
            show.setAttribute('aria-expanded', 'false');
            return;
        }
        try {
            await image.decode();
            if (!values.textContent) {
                const sample = document.createElement('canvas');
                sample.width = 48;
                sample.height = 1;
                const context = sample.getContext('2d');
                context.drawImage(image, 0, 0);
                const pixels = context.getImageData(0, 0, 48, 1).data;
                values.textContent = Array.from({
                    length: 6
                }, (_, row)=>Array.from({
                        length: 8
                    }, (_, i)=>pixels[(row * 8 + i) * 4]).join(' ')).join('\n');
            }
        } catch  {
            values.textContent = 'Abre la postal desde un servidor local para inspeccionar sus píxeles.';
        }
        values.hidden = false;
        show.setAttribute('aria-expanded', 'true');
    };
    show.setAttribute('aria-expanded', 'false');
    wrap.append(image, show, values);
    el('links').append(wrap);
}
function renderChallenge() {
    const meter = el('visual-progress');
    if (!meter.children.length) for(let i = 0; i < 5; i++)meter.append(document.createElement('span'));
    Array.from(meter.children).forEach((band, i)=>band.classList.toggle('active', i < progress));
    const challenge = challenges[selected];
    const solved = selected < progress;
    el('challenge-title').textContent = challenge.name;
    el('brief').textContent = challenge.level + ' · ' + challenge.brief;
    el('data').textContent = challenge.data;
    el('count').textContent = String(progress).padStart(2, '0') + ' / 05 FRAGMENTOS';
    const nav = el('fragments');
    nav.replaceChildren();
    challenges.forEach((item, index)=>{
        const button = document.createElement('button');
        button.textContent = String(index + 1).padStart(2, '0') + (index < progress ? ' ✓' : '');
        button.setAttribute('aria-label', item.name);
        if (index === selected) button.setAttribute('aria-current', 'step');
        button.disabled = index > progress;
        button.onclick = ()=>{
            select(index);
            el('challenge-title').focus({
                preventScroll: true
            });
        };
        nav.append(button);
    });
    const links = el('links');
    links.replaceChildren();
    if (selected === 1) addPostal();
    challenge.links.forEach((file)=>{
        const anchor = document.createElement('a');
        anchor.href = resource(file);
        anchor.textContent = file;
        anchor.download = file;
        links.append(anchor);
    });
    el('answer').hidden = solved;
    el('hint').hidden = solved || difficulty.value === 'hard';
    el('hint').disabled = false;
    el('hint').textContent = 'Mostrar pista';
    const recovered = el('recovered');
    recovered.replaceChildren();
    messages.slice(0, progress).forEach((fragment)=>{
        const li = document.createElement('li');
        li.textContent = fragment;
        recovered.append(li);
    });
}
function select(index) {
    selected = index;
    input.value = '';
    hintIndex = 0;
    renderChallenge();
    feedback.textContent = index < progress ? 'Fragmento recuperado.' : difficulty.value === 'easy' ? challenges[index].hints[0] : '';
    if (index === progress && difficulty.value === 'easy') hintIndex = 1;
}
function openOperation() {
    sequence++;
    scene.matrix = false;
    el('boot').hidden = true;
    operation.hidden = false;
    el('finale').hidden = true;
    el('stage').classList.remove('final-view');
    el('signal').textContent = progress === 5 ? 'TRANSMISIÓN RESTAURADA' : 'OPERACIÓN EN CURSO';
    scene.reveal(progress);
    select(Math.min(progress, 4));
    if (progress === 5) finale(false);
    else moveTo(el('challenge-title'));
}
function begin() {
    if (intro || settings.motion) {
        openOperation();
        return;
    }
    intro = true;
    const ticket = ++sequence;
    const pane = el('boot');
    pane.hidden = false;
    const screen = el('boot-text');
    screen.textContent = '';
    el('skip').focus({
        preventScroll: true
    });
    scene.matrix = true;
    el('signal').textContent = 'ENLACE EN CURSO';
    const delay = settings.low ? 190 : 310;
    boot.forEach((line, index)=>window.setTimeout(()=>{
            if (ticket !== sequence) return;
            screen.textContent += (index ? '\n' : '') + line;
            pane.classList.toggle('glitch', !settings.motion && index % 2 === 0);
            sound.tone(index === boot.length - 1 ? 880 : 350 + index * 35, .14, .10, 0, 'triangle');
        }, index * delay));
    window.setTimeout(()=>{
        if (ticket === sequence) openOperation();
    }, boot.length * delay + 500);
}
function finale(direct) {
    sequence++;
    scene.matrix = false;
    el('boot').hidden = true;
    scene.reveal(5);
    sound.reveal();
    el('signal').textContent = direct ? 'EMISIÓN DE CORTESÍA' : 'TRANSMISIÓN RESTAURADA';
    el('final-mode').textContent = direct ? 'FELICITACIÓN / VISTA DIRECTA' : 'TRANSMISIÓN RESTAURADA / 05 DE 05';
    const quote = el('greeting');
    quote.replaceChildren();
    greeting.forEach((line)=>{
        const p = document.createElement('p');
        p.textContent = line;
        quote.append(p);
    });
    el('finale').hidden = false;
    el('stage').classList.add('final-view');
    el('final-title').focus({
        preventScroll: true
    });
    el('stage').scrollIntoView({
        behavior: settings.motion ? 'auto' : 'smooth',
        block: 'start'
    });
}
const localDossier = document.querySelector('#local-dossier');
if (localDossier) el('dossier-link').onclick = (event)=>{
    event.preventDefault();
    localDossier.showModal();
};
el('start').onclick = begin;
el('skip').onclick = openOperation;
el('direct').onclick = ()=>finale(true);
el('back').onclick = ()=>{
    el('finale').hidden = true;
    el('stage').classList.remove('final-view');
    scene.reveal(progress);
    el('signal').textContent = progress === 5 ? 'TRANSMISIÓN RESTAURADA' : operation.hidden ? 'RELÉ EN ESPERA' : 'OPERACIÓN EN CURSO';
    moveTo(el('start'));
};
difficulty.onchange = ()=>select(selected);
el('hint').onclick = ()=>{
    const hints = challenges[selected].hints;
    feedback.textContent = hints[hintIndex++];
    el('hint').disabled = hintIndex >= hints.length;
};
el('answer').onsubmit = (event)=>{
    event.preventDefault();
    if (selected !== progress) return;
    if (!verify(selected, input.value)) {
        feedback.textContent = 'La baliza no coincide. Revisa la evidencia.';
        return;
    }
    progress++;
    try {
        localStorage.setItem(progressKey, String(progress));
    } catch  {}
    scene.reveal(progress);
    sound.terminal();
    if (progress === challenges.length) {
        select(4);
        finale(false);
        visitor.celebrate();
        return;
    }
    select(progress);
    feedback.textContent = 'Fragmento ' + progress + ' recuperado.' + (difficulty.value === 'easy' ? ' ' + challenges[selected].hints[0] : '');
    moveTo(el('challenge-title'));
};
el('terminal').onsubmit = (event)=>{
    event.preventDefault();
    const field = el('command'), raw = field.value.trim();
    if (!raw) return;
    field.value = '';
    sound.terminal();
    if (isRexCommand(raw)) openArcade();
    if (commandName(raw) === 'clear') {
        log.textContent = '';
        return;
    }
    log.textContent = ((log.textContent ?? '') + '\n$ ' + raw + '\n' + command(raw, progress, buildLabel)).slice(-12000);
    log.scrollTop = log.scrollHeight;
};
