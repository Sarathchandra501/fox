"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FluidSolver = void 0;
const engine_1 = require("@tsparticles/engine");
const CollisionMode_js_1 = require("./CollisionMode.js");
const wallMarginFactor = 0.15, restRetention = 0.1, supportContacts = 5, wallSpringFactor = engine_1.half, minNeighborDistance = 0.0001, solverIterations = 3, separationIterations = 3;
function applyWallSpring(position, margin, maxX, maxY) {
    if (position.x < margin) {
        position.x += (margin - position.x) * wallSpringFactor;
    }
    else if (position.x > maxX) {
        position.x -= (position.x - maxX) * wallSpringFactor;
    }
    if (position.y < margin) {
        position.y += (margin - position.y) * wallSpringFactor;
    }
    else if (position.y > maxY) {
        position.y -= (position.y - maxY) * wallSpringFactor;
    }
}
function clampToWalls(position, margin, maxX, maxY) {
    if (position.x < margin) {
        position.x = margin;
    }
    else if (position.x > maxX) {
        position.x = maxX;
    }
    if (position.y < margin) {
        position.y = margin;
    }
    else if (position.y > maxY) {
        position.y = maxY;
    }
}
class FluidSolver {
    #dir = engine_1.Vector.origin;
    #isNeighbor;
    #maxNeighbors = engine_1.minCount;
    #neighbors = [];
    #owner;
    #ownerZ = engine_1.defaultAngle;
    constructor() {
        this.#isNeighbor = (particle) => {
            const owner = this.#owner, neighbor = particle;
            if (!owner ||
                this.#neighbors.length >= this.#maxNeighbors ||
                neighbor === owner ||
                neighbor.destroyed ||
                neighbor.spawning ||
                !neighbor.options.collisions?.enable ||
                neighbor.options.collisions.mode !== CollisionMode_js_1.CollisionMode.fluid) {
                return false;
            }
            const ownerRadius = owner.getRadius();
            return (Math.abs(Math.round(this.#ownerZ) - Math.round(neighbor.getPosition().z)) <= ownerRadius + neighbor.getRadius());
        };
    }
    separateOverlaps(particle, position, margin, maxX, maxY) {
        const neighbors = this.#neighbors, particlePosition = particle.position;
        particlePosition.setTo(position);
        for (let iteration = 0; iteration < separationIterations; iteration++) {
            for (const neighbor of neighbors) {
                this.#projectPair(particle, neighbor);
            }
        }
        if (margin !== undefined && maxX !== undefined && maxY !== undefined) {
            clampToWalls(particlePosition, margin, maxX, maxY);
        }
    }
    solve(container, particle) {
        const collisionsOptions = particle.options.collisions;
        if (!collisionsOptions) {
            return;
        }
        const fluidOptions = collisionsOptions.fluid, pixelRatio = container.retina.pixelRatio, radius = (0, engine_1.getRangeValue)(fluidOptions.radius) * pixelRatio, radiusSq = radius * Math.abs(radius), stiffness = (0, engine_1.getRangeValue)(fluidOptions.stiffness), nearStiffness = (0, engine_1.getRangeValue)(fluidOptions.nearStiffness), restDensity = (0, engine_1.getRangeValue)(fluidOptions.restDensity), maxForce = (0, engine_1.getRangeValue)(fluidOptions.maxForce), maxNeighbors = fluidOptions.maxNeighbors, particleRadius = particle.getRadius(), position = particle.position, canvasSize = container.canvas.size, hasBounds = canvasSize.width > engine_1.minRadius && canvasSize.height > engine_1.minRadius, margin = hasBounds ? particleRadius * wallMarginFactor : engine_1.minRadius, maxX = canvasSize.width - margin, maxY = canvasSize.height - margin, neighbors = this.#neighbors;
        this.#owner = particle;
        this.#maxNeighbors = maxNeighbors;
        this.#ownerZ = particle.getPosition().z;
        this.#queryNeighbors(container, particle, radius, maxNeighbors);
        for (let iteration = 0; iteration < solverIterations; iteration++) {
            const focalPosition = particle.getPosition();
            let density = 0, densityNear = 0;
            for (const neighbor of neighbors) {
                const dist = (0, engine_1.getDistance)(focalPosition, neighbor.getPosition()), q = engine_1.identity - dist / radius, q2 = q * q;
                density += q2;
                densityNear += q2 * q;
            }
            const pressure = (density - restDensity) * stiffness * engine_1.half, pressureNear = densityNear * nearStiffness * engine_1.half;
            if (hasBounds) {
                applyWallSpring(position, margin, maxX, maxY);
            }
            for (const neighbor of neighbors) {
                const neighborPosition = neighbor.getPosition(), dx = neighborPosition.x - focalPosition.x, dy = neighborPosition.y - focalPosition.y, distanceSq = dx * dx + dy * dy;
                if (distanceSq > radiusSq) {
                    continue;
                }
                const dist = Math.sqrt(distanceSq), q = engine_1.identity - dist / radius, force = (0, engine_1.clamp)(pressure + pressureNear * q, -maxForce, maxForce), contactDistance = particleRadius + neighbor.getRadius(), push = Math.max(q * force * engine_1.half, contactDistance - dist);
                if (dist > minNeighborDistance) {
                    const inverseDist = engine_1.inverseFactorNumerator / dist;
                    this.#dir.x = dx * inverseDist * push;
                    this.#dir.y = dy * inverseDist * push;
                }
                else {
                    this.#dir.x = (particle.id + neighbor.id) % engine_1.double === engine_1.minCount ? engine_1.identity : -engine_1.identity;
                    this.#dir.y = engine_1.defaultAngle;
                    this.#dir.multTo(push);
                }
                position.x -= this.#dir.x;
                position.y -= this.#dir.y;
            }
        }
        this.#queryNeighbors(container, particle, radius, maxNeighbors);
        if (hasBounds) {
            clampToWalls(position, margin, maxX, maxY);
        }
        this.separateOverlaps(particle, position, hasBounds ? margin : undefined, maxX, maxY);
        this.#dampContacts(particle);
        if (hasBounds) {
            this.#cancelWallVelocity(particle, margin, maxX, maxY);
        }
    }
    #cancelWallVelocity(particle, margin, maxX, maxY) {
        const position = particle.position, velocity = particle.velocity;
        if (position.x <= margin) {
            velocity.x = engine_1.defaultAngle;
        }
        else if (position.x >= maxX) {
            velocity.x = engine_1.defaultAngle;
        }
        if (position.y <= margin) {
            velocity.y = engine_1.defaultAngle;
        }
        else if (position.y >= maxY) {
            velocity.y = engine_1.defaultAngle;
        }
    }
    #dampContacts(particle) {
        const neighbors = this.#neighbors, position = particle.position, velocity = particle.velocity;
        let touching = engine_1.minCount;
        for (const neighbor of neighbors) {
            const neighborPosition = neighbor.getPosition(), dx = position.x - neighborPosition.x, dy = position.y - neighborPosition.y, distanceSq = dx * dx + dy * dy, contactDistance = particle.getRadius() + neighbor.getRadius();
            if (distanceSq >= contactDistance * contactDistance || distanceSq <= minNeighborDistance) {
                continue;
            }
            if (++touching < supportContacts) {
                continue;
            }
            velocity.x *= restRetention;
            velocity.y *= restRetention;
            return;
        }
    }
    #projectPair(p1, p2) {
        const pos1 = p1.position, pos2 = p2.position, dx = pos1.x - pos2.x, dy = pos1.y - pos2.y, distanceSq = dx * dx + dy * dy, minDistance = p1.getRadius() + p2.getRadius();
        if (distanceSq >= minDistance * minDistance) {
            return;
        }
        if (distanceSq > minNeighborDistance) {
            const distance = Math.sqrt(distanceSq), inverseDistance = engine_1.inverseFactorNumerator / distance, correction = minDistance - distance;
            pos1.x += dx * inverseDistance * correction;
            pos1.y += dy * inverseDistance * correction;
        }
        else {
            const direction = (p1.id + p2.id) % engine_1.double === engine_1.minCount ? engine_1.identity : -engine_1.identity;
            pos1.x += direction * minDistance;
        }
    }
    #queryNeighbors(container, particle, radius, maxNeighbors) {
        this.#neighbors.length = 0;
        if (radius <= engine_1.minRadius || maxNeighbors <= engine_1.minCount) {
            return;
        }
        container.particles.grid.queryCircle(particle.getPosition(), radius, this.#isNeighbor, this.#neighbors);
    }
}
exports.FluidSolver = FluidSolver;
