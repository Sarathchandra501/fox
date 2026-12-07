"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Attractor = void 0;
const engine_1 = require("@tsparticles/engine");
const Attract_js_1 = require("./Options/Classes/Attract.js");
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const attractFactor = 1000, identity = 1;
class Attractor extends plugin_interactivity_1.ParticlesInteractorBase {
    #maxDistance;
    constructor(container) {
        super(container);
        this.#maxDistance = 0;
    }
    get maxDistance() {
        return this.#maxDistance;
    }
    clear() {
    }
    init() {
    }
    interact(p1) {
        if (!p1.options.attract?.enable) {
            return;
        }
        const container = this.container;
        if ((0, engine_1.isNull)(p1.attractDistance)) {
            const attractDistance = (0, engine_1.getRangeValue)(p1.options.attract.distance);
            if (attractDistance > this.#maxDistance) {
                this.#maxDistance = attractDistance;
            }
            p1.attractDistance = attractDistance * container.retina.pixelRatio;
        }
        const distance = p1.attractDistance, pos1 = p1.getPosition(), query = container.particles.grid.queryCircle(pos1, distance);
        for (const p2 of query) {
            if (p1 === p2 || !p2.options.attract?.enable || p2.destroyed || p2.spawning) {
                continue;
            }
            const pos2 = p2.getPosition(), dx = pos1.x - pos2.x, dy = pos1.y - pos2.y, rotate = p1.options.attract.rotate, ax = dx / (rotate.x * attractFactor), ay = dy / (rotate.y * attractFactor), p1Factor = p2.size.value / p1.size.value, p2Factor = identity / p1Factor;
            p1.velocity.x -= ax * p1Factor;
            p1.velocity.y -= ay * p1Factor;
            p2.velocity.x += ax * p2Factor;
            p2.velocity.y += ay * p2Factor;
        }
    }
    isEnabled(particle) {
        return particle.options.attract?.enable ?? false;
    }
    loadParticlesOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "attract", Attract_js_1.Attract, ...sources);
    }
    reset() {
    }
}
exports.Attractor = Attractor;
