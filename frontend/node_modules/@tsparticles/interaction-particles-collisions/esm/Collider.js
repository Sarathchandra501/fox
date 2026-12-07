import { double, getDistanceSq, getRangeValue, loadOptionProperty, } from "@tsparticles/engine";
import { ParticlesInteractorBase } from "@tsparticles/plugin-interactivity";
import { CollisionMode } from "./CollisionMode.js";
import { Collisions } from "./Options/Classes/Collisions.js";
import { FluidSolver } from "./Fluid.js";
import { resolveCollision } from "./ResolveCollision.js";
export class Collider extends ParticlesInteractorBase {
    #fluidSolver;
    #maxDistance;
    constructor(container) {
        super(container);
        this.#fluidSolver = new FluidSolver();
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
        if (collisions.mode === CollisionMode.fluid) {
            const fluidRadius = getRangeValue(collisions.fluid.radius);
            if (fluidRadius > this.#maxDistance) {
                this.#maxDistance = fluidRadius;
            }
            this.#fluidSolver.solve(this.container, p1);
            return;
        }
        const container = this.container, pos1 = p1.getPosition(), radius1 = p1.getRadius(), query = container.particles.grid.queryCircle(pos1, radius1 * double);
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
            if (getDistanceSq(pos1, pos2) > contactDistance * contactDistance) {
                continue;
            }
            resolveCollision(p1, p2, delta, container.retina.pixelRatio);
        }
    }
    isEnabled(particle) {
        return !!particle.options.collisions?.enable;
    }
    loadParticlesOptions(options, ...sources) {
        loadOptionProperty(options, "collisions", Collisions, ...sources);
    }
    reset(_interactivityData, _particle) {
    }
}
