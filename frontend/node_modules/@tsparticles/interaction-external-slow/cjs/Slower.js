"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Slower = void 0;
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const engine_1 = require("@tsparticles/engine");
const Slow_js_1 = require("./Options/Classes/Slow.js");
const SlowModifier_js_1 = require("./SlowModifier.js");
const slowMode = "slow";
class Slower extends plugin_interactivity_1.ExternalInteractorBase {
    #maxDistance;
    #modifiers = new WeakMap();
    constructor(container) {
        super(container);
        this.#maxDistance = 0;
    }
    get maxDistance() {
        return this.#maxDistance;
    }
    clear(particle, _delta, force) {
        const mod = this.#modifiers.get(particle);
        if (mod?.enabled && !force) {
            return;
        }
        particle.removeModifier(slowMode);
        this.#modifiers.delete(particle);
    }
    getOrCreateModifier(particle) {
        let mod = this.#modifiers.get(particle);
        if (!mod) {
            mod = new SlowModifier_js_1.SlowModifier();
            this.#modifiers.set(particle, mod);
        }
        if (particle.getModifier(mod.id) !== mod) {
            particle.addModifier(mod);
        }
        return mod;
    }
    init() {
        const container = this.container, slow = container.actualOptions.interactivity?.modes.slow;
        if (!slow) {
            return;
        }
        this.#maxDistance = slow.radius;
        container.retina.slowModeRadius = slow.radius * container.retina.pixelRatio;
    }
    interact() {
    }
    isEnabled(interactivityData, particle) {
        const container = this.container, mouse = interactivityData.mouse, events = (particle?.interactivity ?? container.actualOptions.interactivity)?.events;
        return !!events?.onHover.enable && !!mouse.position && (0, engine_1.isInArray)(slowMode, events.onHover.mode);
    }
    loadModeOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "slow", Slow_js_1.Slow, ...sources);
    }
    reset(interactivityData, particle) {
        const mod = this.#modifiers.get(particle);
        if (mod) {
            mod.enabled = false;
        }
        const container = this.container, options = container.actualOptions, mousePos = interactivityData.mouse.position, radius = container.retina.slowModeRadius, slowOptions = options.interactivity?.modes.slow;
        if (!slowOptions || !radius || radius < engine_1.minRadius || !mousePos) {
            return;
        }
        const particlePos = particle.getPosition(), dist = (0, engine_1.getDistance)(mousePos, particlePos), proximityFactor = dist / radius, slowFactor = slowOptions.factor;
        if (dist > radius) {
            return;
        }
        const activeMod = this.getOrCreateModifier(particle);
        activeMod.enabled = true;
        activeMod.speedFactor = proximityFactor / slowFactor;
    }
}
exports.Slower = Slower;
