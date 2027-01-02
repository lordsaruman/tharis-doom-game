// Adapted from Tharis Doom PE 34bbc865, assets/js/arena-controller.js. Native scene, timing and cleanup.
let combatAudio;
export function unlockSound() { try {
    combatAudio ??= new AudioContext();
    combatAudio.resume();
}
catch { } }
export const drawFrames = (dx, dy) => [{ transform: 'scale(.7)', offset: 0, easing: 'cubic-bezier(.42,0,.6,1)' }, { transform: 'translate(' + dx * .55 + 'px,' + (dy * .55 - 45) + 'px) scale(1.12) rotate(-12deg)', offset: .52, easing: 'cubic-bezier(.15,.65,.25,1)' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1)', offset: 1 }];
export const summonFrames = (dx, dy, scale) => [{ transform: 'translate(0,0) scale(1)', offset: 0, easing: 'cubic-bezier(.42,0,.7,1)' }, { transform: 'translate(' + dx * .5 + 'px,' + (dy * .5 - 35) + 'px) scale(1.08)', offset: .43, easing: 'cubic-bezier(.3,.05,.8,.8)' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + (scale * .97) + ')', offset: .88, easing: 'ease-out' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')', offset: 1 }];
export function controller(dialog) {
    let flight = null, flightEpoch = 0, duration = 550, sound = true;
    function combatSound() { try {
        combatAudio = combatAudio || new AudioContext();
        combatAudio.resume();
        const ac = combatAudio, t = ac.currentTime, m = ac.createGain(), c = ac.createDynamicsCompressor();
        m.gain.value = .18;
        m.connect(c).connect(ac.destination);
        function burst(start, dur, f, amp, rough) { const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) {
            let n = Math.random() * 2 - 1;
            last = .65 * last + .35 * n;
            d[i] = (n * .55 + last * .9) * (1 - rough + rough * Math.pow(Math.abs(Math.sin(i * .021 + Math.sin(i * .003) * 3)), 3));
        } const s = ac.createBufferSource(), filter = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; filter.type = 'bandpass'; filter.frequency.setValueAtTime(f, t + start); filter.frequency.exponentialRampToValueAtTime(f * .35, t + start + dur); g.gain.setValueAtTime(.001, t + start); g.gain.exponentialRampToValueAtTime(amp, t + start + .004); g.gain.exponentialRampToValueAtTime(.001, t + start + dur); s.connect(filter).connect(g).connect(m); s.start(t + start); s.stop(t + start + dur); }
        burst(0, .14, 3800, .65, 0);
        burst(.125, .18, 2800, 2.8, .3);
        burst(.13, .32, 780, 3.5, .65);
        burst(.145, .23, 1800, 1.7, .8);
        burst(.19, .13, 950, 1.1, .9);
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.setValueAtTime(165, t + .13);
        o.frequency.exponentialRampToValueAtTime(32, t + .48);
        g.gain.setValueAtTime(2.4, t + .13);
        g.gain.exponentialRampToValueAtTime(.001, t + .48);
        o.connect(g).connect(m);
        o.start(t + .13);
        o.stop(t + .48);
    }
    catch (e) { } }
    function ambientResponse(kind, target) { if (!dialog.isConnected || !target || matchMedia('(prefers-reduced-motion: reduce)').matches)
        return; try {
        const layer = dialog.querySelector('.td-v6-effects'), b = layer.getBoundingClientRect(), r = target.getBoundingClientRect();
        if (!b.width || !b.height)
            return;
        layer.querySelector('.td-b01-response')?.remove();
        const el = document.createElement('i');
        el.className = 'td-b01-response';
        el.dataset.kind = kind;
        el.setAttribute('aria-hidden', 'true');
        Object.assign(el.style, { position: 'absolute', pointerEvents: 'none', left: ((r.left + r.width / 2 - b.left) / b.width * 100) + '%', top: ((r.top + r.height / 2 - b.top) / b.height * 100) + '%', width: '16%', height: '20%', borderRadius: '50%', background: kind === 'impact' ? 'radial-gradient(ellipse,rgba(255,175,83,.22),transparent 70%)' : 'radial-gradient(ellipse,rgba(157,112,255,.20),transparent 70%)' });
        layer.append(el);
        const anim = el.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.65)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .2 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.45)' }], { duration: (kind === 'impact' ? 420 : 520) * duration / 550, easing: 'ease-out' });
        anim.finished.then(() => el.remove(), () => el.remove());
    }
    catch (e) {
        dialog.querySelector('.td-b01-response')?.remove();
    } }
    function combatFX(owner, source, target, finish, impact = () => { }) { const x = source.getBoundingClientRect(), y = target.getBoundingClientRect(), base = owner.getBoundingClientRect(), dx = y.left + y.width / 2 - x.left - x.width / 2, dy = y.top + y.height / 2 - x.top - x.height / 2, epoch = ++flightEpoch, ghost = source.cloneNode(true), extras = [], timers = []; const glow = "drop-shadow(0 0 8px #e7b85b) drop-shadow(0 0 12px #d7a444)", none = "drop-shadow(0 0 0 transparent) drop-shadow(0 0 0 transparent)"; function node(el, r) { el.classList.add("td-arena-flight", "td-combat-fx"); Object.assign(el.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" }); dialog.append(el); return el; } node(ghost, x); ghost.style.visibility = "visible"; owner.classList.remove("td-combat-ready", "td-attack-selected"); source.style.visibility = "hidden"; const landing = base.top - x.top; const anim = ghost.animate([{ transform: "translate(0,0)", filter: glow, offset: 0 }, { transform: "translate(" + dx * .88 + "px," + dy * .88 + "px) rotate(7deg)", filter: glow, offset: .06 }, { transform: "translate(" + dx * .75 + "px," + dy * .75 + "px)", filter: glow, offset: .11 }, { transform: "translateY(" + (landing - 10) + "px)", filter: glow, offset: .26 }, { transform: "translateY(" + (landing - 15) + "px)", filter: glow, offset: .41 }, { transform: "translateY(" + (landing - 7) + "px)", filter: "drop-shadow(0 0 5px #d7a44488)", offset: .61 }, { transform: "translateY(" + (landing - 9) + "px)", filter: "drop-shadow(0 0 4px #d7a44455)", offset: .70 }, { transform: "translateY(" + landing + "px)", filter: none, offset: 1 }], { duration: duration, easing: "linear", fill: "forwards" }); function cleanup() { timers.forEach(clearTimeout); extras.forEach(e => e.remove()); source.style.visibility = ""; ghost.remove(); } flight = { node: ghost, animation: anim, cleanup }; if (sound)
        combatSound(); for (let i = 0; i < 8; i++)
        timers.push(setTimeout(() => { if (epoch !== flightEpoch)
            return; const g = node((source.querySelector('img') || source).cloneNode(), ghost.getBoundingClientRect()); extras.push(g); g.style.zIndex = "100"; g.animate([{ opacity: .45, filter: glow }, { opacity: 0, filter: none }], { duration: duration * .45 }).finished.then(() => g.remove(), () => { }); }, i * duration * .018)); timers.push(setTimeout(() => { if (epoch !== flightEpoch)
        return; ambientResponse('impact', target); impact(ghost); target.animate([{ filter: "brightness(2.8)", translate: "8px" }, { filter: "brightness(1)", translate: "0px" }], { duration: duration * .45 }); dialog.querySelector(".arenaScene").animate([0, -9, 8, -5, 3, -1, 0].map(v => ({ transform: "translateX(" + v + "px)" })), { duration: duration * .42 }); for (let i = 0; i < 22; i++) {
        const q = node(document.createElement("i"), { left: y.left + y.width / 2, top: y.top + y.height / 2, width: 4, height: 4 });
        extras.push(q);
        q.style.background = "#ffe0a0";
        q.style.boxShadow = "0 0 8px #ff9d42";
        q.style.borderRadius = "50%";
        const a = i * Math.PI / 11, d = 30 + Math.random() * 65;
        q.animate([{ opacity: 1 }, { opacity: 0, transform: "translate(" + Math.cos(a) * d + "px," + Math.sin(a) * d + "px)" }], { duration: duration * .5 }).finished.then(() => q.remove(), () => { });
    } }, duration * .11)); anim.finished.then(() => { if (epoch !== flightEpoch)
        return; cleanup(); flight = null; finish(); }, () => { }); }
    function cancelFlight() { dialog.querySelectorAll('.td-combat-text,.td-trait-pulse').forEach(el => el.remove()); dialog.querySelector('.td-b01-response')?.remove(); flightEpoch++; if (flight) {
        flight.animation?.cancel();
        flight.cleanup?.();
        flight.node.remove();
        flight = null;
    } }
    return { cancelFlight, ambientResponse,
        impact(audio) { sound = audio; combatSound(); },
        strike(owner, source, target, ms, audio, finish) { duration = ms; sound = audio; combatFX(owner, source, target, finish); } };
}
