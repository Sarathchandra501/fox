"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutOutMode = void 0;
const engine_1 = require("@tsparticles/engine");
const updateVector = engine_1.Vector.origin;
class OutOutMode {
    modes;
    #container;
    constructor(container) {
        this.#container = container;
        this.modes = [engine_1.OutMode.out];
    }
    update(particle, direction, _delta, outMode) {
        if (!this.modes.includes(outMode)) {
            return;
        }
        const container = this.#container;
        if (particle.outType === engine_1.ParticleOutType.inside) {
            this.#applyOutModeInside(particle, container);
        }
        else {
            if (particle.isInsideCanvasForOutMode(outMode, direction)) {
                return;
            }
            if (particle.outType === engine_1.ParticleOutType.outside) {
                this.#applyParticleModeOutside(particle);
            }
            else {
                this.#applyOutModeNormal(particle, container, direction);
            }
        }
    }
    #applyOutModeInside(particle, container) {
        const { x: vx, y: vy } = particle.velocity;
        updateVector.setTo(engine_1.originPoint);
        updateVector.length = particle.moveCenter.radius;
        updateVector.angle = particle.velocity.angle + Math.PI;
        updateVector.addTo(particle.moveCenter);
        const dx = particle.position.x - updateVector.x, dy = particle.position.y - updateVector.y;
        if ((vx <= engine_1.minVelocity && dx >= engine_1.minDistance) ||
            (vy <= engine_1.minVelocity && dy >= engine_1.minDistance) ||
            (vx >= engine_1.minVelocity && dx <= engine_1.minDistance) ||
            (vy >= engine_1.minVelocity && dy <= engine_1.minDistance)) {
            return;
        }
        particle.position.x = Math.floor((0, engine_1.randomInRangeValue)({
            min: 0,
            max: container.canvas.size.width,
        }));
        particle.position.y = Math.floor((0, engine_1.randomInRangeValue)({
            min: 0,
            max: container.canvas.size.height,
        }));
        const newDx = particle.position.x - particle.moveCenter.x, newDy = particle.position.y - particle.moveCenter.y;
        particle.direction = Math.atan2(-newDy, -newDx);
        particle.velocity.angle = particle.direction;
        particle.justWarped = true;
    }
    #applyOutModeNormal(particle, container, direction) {
        const warp = particle.options.move.warp, canvasSize = container.canvas.size, sizeValue = particle.getRadius(), newPos = {
            bottom: canvasSize.height + sizeValue + particle.offset.y,
            left: -sizeValue - particle.offset.x,
            right: canvasSize.width + sizeValue + particle.offset.x,
            top: -sizeValue - particle.offset.y,
        }, nextBounds = (0, engine_1.calculateBounds)(particle.position, sizeValue);
        if (direction === engine_1.OutModeDirection.right && nextBounds.left > canvasSize.width + particle.offset.x) {
            particle.position.x = newPos.left;
            particle.initialPosition.x = particle.position.x;
            if (!warp) {
                particle.position.y = (0, engine_1.getRandom)() * canvasSize.height;
                particle.initialPosition.y = particle.position.y;
            }
            particle.justWarped = true;
        }
        else if (direction === engine_1.OutModeDirection.left && nextBounds.right < -particle.offset.x) {
            particle.position.x = newPos.right;
            particle.initialPosition.x = particle.position.x;
            if (!warp) {
                particle.position.y = (0, engine_1.getRandom)() * canvasSize.height;
                particle.initialPosition.y = particle.position.y;
            }
            particle.justWarped = true;
        }
        if (direction === engine_1.OutModeDirection.bottom && nextBounds.top > canvasSize.height + particle.offset.y) {
            if (!warp) {
                particle.position.x = (0, engine_1.getRandom)() * canvasSize.width;
                particle.initialPosition.x = particle.position.x;
            }
            particle.position.y = newPos.top;
            particle.initialPosition.y = particle.position.y;
            particle.justWarped = true;
        }
        else if (direction === engine_1.OutModeDirection.top && nextBounds.bottom < -particle.offset.y) {
            if (!warp) {
                particle.position.x = (0, engine_1.getRandom)() * canvasSize.width;
                particle.initialPosition.x = particle.position.x;
            }
            particle.position.y = newPos.bottom;
            particle.initialPosition.y = particle.position.y;
            particle.justWarped = true;
        }
    }
    #applyParticleModeOutside(particle) {
        particle.position.x =
            Math.floor((0, engine_1.randomInRangeValue)({
                min: -particle.moveCenter.radius,
                max: particle.moveCenter.radius,
            })) + particle.moveCenter.x;
        particle.position.y =
            Math.floor((0, engine_1.randomInRangeValue)({
                min: -particle.moveCenter.radius,
                max: particle.moveCenter.radius,
            })) + particle.moveCenter.y;
        const dx = particle.position.x - particle.moveCenter.x, dy = particle.position.y - particle.moveCenter.y;
        if (particle.moveCenter.radius) {
            particle.direction = Math.atan2(dy, dx);
            particle.velocity.angle = particle.direction;
        }
        particle.justWarped = true;
    }
}
exports.OutOutMode = OutOutMode;
