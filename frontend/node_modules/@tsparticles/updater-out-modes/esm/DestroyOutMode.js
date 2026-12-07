import { OutMode, ParticleOutType, minVelocity, } from "@tsparticles/engine";
export class DestroyOutMode {
    modes;
    constructor(_container) {
        this.modes = [OutMode.destroy];
    }
    update(particle, direction, _delta, outMode) {
        if (!this.modes.includes(outMode)) {
            return;
        }
        switch (particle.outType) {
            case ParticleOutType.normal:
            case ParticleOutType.outside:
                if (particle.isInsideCanvasForOutMode(outMode, direction)) {
                    return;
                }
                break;
            case ParticleOutType.inside: {
                const dx = particle.position.x - particle.moveCenter.x, dy = particle.position.y - particle.moveCenter.y, { x: vx, y: vy } = particle.velocity;
                if ((vx < minVelocity && dx > particle.moveCenter.radius) ||
                    (vy < minVelocity && dy > particle.moveCenter.radius) ||
                    (vx >= minVelocity && dx < -particle.moveCenter.radius) ||
                    (vy >= minVelocity && dy < -particle.moveCenter.radius)) {
                    return;
                }
                break;
            }
        }
        particle.destroy(true);
    }
}
