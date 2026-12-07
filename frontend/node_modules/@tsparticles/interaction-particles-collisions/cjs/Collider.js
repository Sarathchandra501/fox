"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Collider = void 0;
const engine_1 = require("@tsparticles/engine");
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const CollisionMode_js_1 = require("./CollisionMode.js");
const Collisions_js_1 = require("./Options/Classes/Collisions.js");
const Fluid_js_1 = require("./Fluid.js");
const ResolveCollision_js_1 = require("./ResolveCollision.js");
class Collider extends plugin_interactivity_1.ParticlesInteractorBase {
    #fluidSolver;
    #maxDistance;
    constructor(container) {
        super(container);
        this.#fluidSolver = new Fluid_js_1.FluidSolver();
        this.#maxDistance = 0;
    }
    get maxDistance() {
        return this.#maxDistance;
    }
    clear() {
    }
    init() {
    }
    interact(p1, _interactivityData, delta) {
        if (p1.destroyed || p1.spawning) {
            return;
        }
        const collisions = p1.options.collisions;
        if (!collisions?.enable) {
            return;
        }
        if (collisions.mode === CollisionMode_js_1.CollisionMode.fluid) {
            const fluidRadius = (0, engine_1.getRangeValue)(collisions.fluid.radius);
            if (fluidRadius > this.#maxDistance) {
                this.#maxDistance = fluidRadius;
            }
            this.#fluidSolver.solve(this.container, p1);
            return;
        }
        const container = this.container, pos1 = p1.getPosition(), radius1 = p1.getRadius(), query = container.particles.grid.queryCircle(pos1, radius1 * engine_1.double);
        for (const p2 of query) {
            if (p1 === p2 ||
                !p2.options.collisions?.enable ||
                collisions.mode !== p2.options.collisions.mode ||
                p2.destroyed ||
                p2.spawning) {
                continue;
            }
            const pos2 = p2.getPosition(), radius2 = p2.getRadius();
            if (radius1 < radius2 || (radius1 === radius2 && p1.id > p2.id)) {
                continue;
            }
            const contactDistance = radius1 + radius2;
            if (contactDistance < 0 || Math.abs(Math.round(pos1.z) - Math.round(pos2.z)) > contactDistance) {
                continue;
            }
            if ((0, engine_1.getDistanceSq)(pos1, pos2) > contactDistance * contactDistance) {
                continue;
            }
            (0, ResolveCollision_js_1.resolveCollision)(p1, p2, delta, container.retina.pixelRatio);
        }
    }
    isEnabled(particle) {
        return !!particle.options.collisions?.enable;
    }
    loadParticlesOptions(options, ...sources) {
        (0, engine_1.loadOptionProperty)(options, "collisions", Collisions_js_1.Collisions, ...sources);
    }
    reset(_interactivityData, _particle) {
    }
}
exports.Collider = Collider;
