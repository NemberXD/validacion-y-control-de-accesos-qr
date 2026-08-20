/**
 * Sistema de Audio Sintetizado (Web Audio API)
 * No requiere descargar archivos de audio externos ni internet.
 */

class SoundEffects {
    constructor() {
        this.ctx = null;
    }

    _init() {
        if (!this.ctx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContext();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    // Sonido agradable de doble tono para ACCESO CONCEDIDO (Verde)
    playSuccess() {
        try {
            this._init();
            const now = this.ctx.currentTime;
            
            const osc1 = this.ctx.createOscillator();
            const osc2 = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(587.33, now); // Re5 (D5)
            osc1.frequency.setValueAtTime(880.00, now + 0.1); // La5 (A5)

            gain.gain.setValueAtTime(0.3, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

            osc1.connect(gain);
            gain.connect(this.ctx.destination);

            osc1.start(now);
            osc1.stop(now + 0.35);
        } catch (e) {
            console.warn("Audio no permitido o bloqueado por navegador", e);
        }
    }

    // Sonido grave y seco de alarma para ACCESO DENEGADO / DUPLICADO (Rojo)
    playError() {
        try {
            this._init();
            const now = this.ctx.currentTime;
            
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.setValueAtTime(110, now + 0.15);

            gain.gain.setValueAtTime(0.4, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now);
            osc.stop(now + 0.45);
        } catch (e) {
            console.warn("Audio no permitido", e);
        }
    }

    // Tono de advertencia para código inválido / formato erróneo (Amarillo)
    playWarning() {
        try {
            this._init();
            const now = this.ctx.currentTime;
            
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(350, now);
            osc.frequency.setValueAtTime(300, now + 0.12);
            osc.frequency.setValueAtTime(250, now + 0.24);

            gain.gain.setValueAtTime(0.35, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now);
            osc.stop(now + 0.4);
        } catch (e) {
            console.warn("Audio no permitido", e);
        }
    }
}

const sounds = new SoundEffects();
