export class Sound {
    ctx;
    output;
    music;
    step = 0;
    get active() {
        return Boolean(this.output);
    }
    async toggle() {
        if (this.output) {
            this.output.disconnect();
            this.output = undefined;
            window.clearInterval(this.music);
            return;
        }
        this.ctx ??= new AudioContext();
        await this.ctx.resume();
        this.output = this.ctx.createGain();
        this.output.gain.value = .23;
        this.output.connect(this.ctx.destination);
        this.score();
        this.music = window.setInterval(()=>this.score(), 4100);
    }
    tone(hz, duration, gain = .1, offset = 0, type = 'sine') {
        if (!this.ctx || !this.output) return;
        const t = this.ctx.currentTime + offset;
        const note = this.ctx.createOscillator();
        const shape = this.ctx.createGain();
        note.type = type;
        note.frequency.value = hz;
        shape.gain.setValueAtTime(.0001, t);
        shape.gain.exponentialRampToValueAtTime(gain, t + Math.min(.32, duration / 4));
        shape.gain.exponentialRampToValueAtTime(.0001, t + duration);
        note.connect(shape).connect(this.output);
        note.start(t);
        note.stop(t + duration + .02);
        note.onended = ()=>{
            note.disconnect();
            shape.disconnect();
        };
    }
    score() {
        const chord = [
            [
                55,
                130.81,
                164.81,
                196
            ],
            [
                43.65,
                130.81,
                174.61,
                220
            ],
            [
                65.41,
                146.83,
                196,
                246.94
            ],
            [
                49,
                123.47,
                146.83,
                196
            ]
        ][this.step++ % 4];
        chord.forEach((hz, i)=>{
            this.tone(hz, 5.8, .13, i * .17, 'triangle');
            this.tone(hz * 4, 1.7, .055, i * .67);
        });
    }
    terminal() {
        this.tone(740, .1, .13, 0, 'square');
        this.tone(1040, .16, .10, .095);
    }
    reveal() {
        [
            130.81,
            196,
            261.63,
            329.63,
            523.25
        ].forEach((hz, i)=>this.tone(hz, 2.3, .19, i * .15, 'triangle'));
    }
}
