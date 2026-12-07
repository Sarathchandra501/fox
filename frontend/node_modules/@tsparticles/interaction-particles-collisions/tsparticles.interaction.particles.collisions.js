(function(g){g.__tsParticlesInternals=g.__tsParticlesInternals||{};g.__tsParticlesInternals.bundles=g.__tsParticlesInternals.bundles||{};g.__tsParticlesInternals.effects=g.__tsParticlesInternals.effects||{};g.__tsParticlesInternals.engine=g.__tsParticlesInternals.engine||{};g.__tsParticlesInternals.interactions=g.__tsParticlesInternals.interactions||{};g.__tsParticlesInternals.palettes=g.__tsParticlesInternals.palettes||{};g.__tsParticlesInternals.paths=g.__tsParticlesInternals.paths||{};g.__tsParticlesInternals.plugins=g.__tsParticlesInternals.plugins||{};g.__tsParticlesInternals.plugins=g.__tsParticlesInternals.plugins||{};g.__tsParticlesInternals.plugins.emittersShapes=g.__tsParticlesInternals.plugins.emittersShapes||{};g.__tsParticlesInternals.presets=g.__tsParticlesInternals.presets||{};g.__tsParticlesInternals.shapes=g.__tsParticlesInternals.shapes||{};g.__tsParticlesInternals.updaters=g.__tsParticlesInternals.updaters||{};g.__tsParticlesInternals.utils=g.__tsParticlesInternals.utils||{};g.__tsParticlesInternals.canvas=g.__tsParticlesInternals.canvas||{};g.__tsParticlesInternals.canvas=g.__tsParticlesInternals.canvas||{};g.__tsParticlesInternals.canvas.utils=g.__tsParticlesInternals.canvas.utils||{};g.__tsParticlesInternals.path=g.__tsParticlesInternals.path||{};g.__tsParticlesInternals.path=g.__tsParticlesInternals.path||{};g.__tsParticlesInternals.path.utils=g.__tsParticlesInternals.path.utils||{};var __tsProxyFactory=typeof Proxy!=="undefined"?function(obj){return new Proxy(obj,{get:function(target,key){if(!(key in target)){target[key]={};}return target[key];}});}:function(obj){return obj;};g.__tsParticlesInternals.bundles=__tsProxyFactory(g.__tsParticlesInternals.bundles);g.__tsParticlesInternals.effects=__tsProxyFactory(g.__tsParticlesInternals.effects);g.__tsParticlesInternals.interactions=__tsProxyFactory(g.__tsParticlesInternals.interactions);g.__tsParticlesInternals.palettes=__tsProxyFactory(g.__tsParticlesInternals.palettes);g.__tsParticlesInternals.paths=__tsProxyFactory(g.__tsParticlesInternals.paths);g.__tsParticlesInternals.plugins=__tsProxyFactory(g.__tsParticlesInternals.plugins);g.__tsParticlesInternals.plugins.emittersShapes=__tsProxyFactory(g.__tsParticlesInternals.plugins.emittersShapes);g.__tsParticlesInternals.presets=__tsProxyFactory(g.__tsParticlesInternals.presets);g.__tsParticlesInternals.shapes=__tsProxyFactory(g.__tsParticlesInternals.shapes);g.__tsParticlesInternals.updaters=__tsProxyFactory(g.__tsParticlesInternals.updaters);g.__tsParticlesInternals.utils=__tsProxyFactory(g.__tsParticlesInternals.utils);g.__tsParticlesInternals.canvas=__tsProxyFactory(g.__tsParticlesInternals.canvas);g.__tsParticlesInternals.path=__tsProxyFactory(g.__tsParticlesInternals.path);})(typeof globalThis!=="undefined"?globalThis:typeof window!=="undefined"?window:this);
(function (g) {
/* Particles Interaction v4.6.0 */
g.__tsParticlesInternals = g.__tsParticlesInternals || {};
g.__tsParticlesInternals.interactions = g.__tsParticlesInternals.interactions || {};
(function (exports, engine, pluginInteractivity) {
    'use strict';

    var CollisionMode;
    (function (CollisionMode) {
        CollisionMode["absorb"] = "absorb";
        CollisionMode["bounce"] = "bounce";
        CollisionMode["destroy"] = "destroy";
        CollisionMode["fluid"] = "fluid";
    })(CollisionMode || (CollisionMode = {}));

    class CollisionsAbsorb {
        speed = 2;
        load(data) {
            if (engine.isNull(data)) {
                return;
            }
            engine.loadProperty(this, "speed", data.speed);
        }
    }

    class CollisionsFluid {
        maxForce = 2.5;
        maxNeighbors = 64;
        nearStiffness = 0.5;
        radius = 30;
        restDensity = 3;
        stiffness = 0.5;
        load(data) {
            if (engine.isNull(data)) {
                return;
            }
            engine.loadRangeProperty(this, "maxForce", data.maxForce);
            engine.loadProperty(this, "maxNeighbors", data.maxNeighbors);
            engine.loadRangeProperty(this, "nearStiffness", data.nearStiffness);
            engine.loadRangeProperty(this, "radius", data.radius);
            engine.loadRangeProperty(this, "restDensity", data.restDensity);
            engine.loadRangeProperty(this, "stiffness", data.stiffness);
        }
    }

    class CollisionsOverlap {
        enable = true;
        retries = 0;
        load(data) {
            if (engine.isNull(data)) {
                return;
            }
            engine.loadProperty(this, "enable", data.enable);
            engine.loadProperty(this, "retries", data.retries);
        }
    }

    class Collisions {
        absorb = new CollisionsAbsorb();
        bounce = new engine.ParticlesBounce();
        enable = false;
        fluid = new CollisionsFluid();
        maxSpeed = 50;
        mode = CollisionMode.bounce;
        overlap = new CollisionsOverlap();
        load(data) {
            if (engine.isNull(data)) {
                return;
            }
            this.absorb.load(data.absorb);
            this.bounce.load(data.bounce);
            engine.loadProperty(this, "enable", data.enable);
            this.fluid.load(data.fluid);
            engine.loadRangeProperty(this, "maxSpeed", data.maxSpeed);
            engine.loadProperty(this, "mode", data.mode);
            this.overlap.load(data.overlap);
        }
    }

    const wallMarginFactor = 0.15, restRetention = 0.1, supportContacts = 5, wallSpringFactor = engine.half, minNeighborDistance = 0.0001, solverIterations = 3, separationIterations = 3;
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
        #dir = engine.Vector.origin;
        #isNeighbor;
        #maxNeighbors = engine.minCount;
        #neighbors = [];
        #owner;
        #ownerZ = engine.defaultAngle;
        constructor() {
            this.#isNeighbor = (particle) => {
                const owner = this.#owner, neighbor = particle;
                if (!owner ||
                    this.#neighbors.length >= this.#maxNeighbors ||
                    neighbor === owner ||
                    neighbor.destroyed ||
                    neighbor.spawning ||
                    !neighbor.options.collisions?.enable ||
                    neighbor.options.collisions.mode !== CollisionMode.fluid) {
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
            const fluidOptions = collisionsOptions.fluid, pixelRatio = container.retina.pixelRatio, radius = engine.getRangeValue(fluidOptions.radius) * pixelRatio, radiusSq = radius * Math.abs(radius), stiffness = engine.getRangeValue(fluidOptions.stiffness), nearStiffness = engine.getRangeValue(fluidOptions.nearStiffness), restDensity = engine.getRangeValue(fluidOptions.restDensity), maxForce = engine.getRangeValue(fluidOptions.maxForce), maxNeighbors = fluidOptions.maxNeighbors, particleRadius = particle.getRadius(), position = particle.position, canvasSize = container.canvas.size, hasBounds = canvasSize.width > engine.minRadius && canvasSize.height > engine.minRadius, margin = hasBounds ? particleRadius * wallMarginFactor : engine.minRadius, maxX = canvasSize.width - margin, maxY = canvasSize.height - margin, neighbors = this.#neighbors;
            this.#owner = particle;
            this.#maxNeighbors = maxNeighbors;
            this.#ownerZ = particle.getPosition().z;
            this.#queryNeighbors(container, particle, radius, maxNeighbors);
            for (let iteration = 0; iteration < solverIterations; iteration++) {
                const focalPosition = particle.getPosition();
                let density = 0, densityNear = 0;
                for (const neighbor of neighbors) {
                    const dist = engine.getDistance(focalPosition, neighbor.getPosition()), q = engine.identity - dist / radius, q2 = q * q;
                    density += q2;
                    densityNear += q2 * q;
                }
                const pressure = (density - restDensity) * stiffness * engine.half, pressureNear = densityNear * nearStiffness * engine.half;
                if (hasBounds) {
                    applyWallSpring(position, margin, maxX, maxY);
                }
                for (const neighbor of neighbors) {
                    const neighborPosition = neighbor.getPosition(), dx = neighborPosition.x - focalPosition.x, dy = neighborPosition.y - focalPosition.y, distanceSq = dx * dx + dy * dy;
                    if (distanceSq > radiusSq) {
                        continue;
                    }
                    const dist = Math.sqrt(distanceSq), q = engine.identity - dist / radius, force = engine.clamp(pressure + pressureNear * q, -maxForce, maxForce), contactDistance = particleRadius + neighbor.getRadius(), push = Math.max(q * force * engine.half, contactDistance - dist);
                    if (dist > minNeighborDistance) {
                        const inverseDist = engine.inverseFactorNumerator / dist;
                        this.#dir.x = dx * inverseDist * push;
                        this.#dir.y = dy * inverseDist * push;
                    }
                    else {
                        this.#dir.x = (particle.id + neighbor.id) % engine.double === engine.minCount ? engine.identity : -engine.identity;
                        this.#dir.y = engine.defaultAngle;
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
                velocity.x = engine.defaultAngle;
            }
            else if (position.x >= maxX) {
                velocity.x = engine.defaultAngle;
            }
            if (position.y <= margin) {
                velocity.y = engine.defaultAngle;
            }
            else if (position.y >= maxY) {
                velocity.y = engine.defaultAngle;
            }
        }
        #dampContacts(particle) {
            const neighbors = this.#neighbors, position = particle.position, velocity = particle.velocity;
            let touching = engine.minCount;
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
                const distance = Math.sqrt(distanceSq), inverseDistance = engine.inverseFactorNumerator / distance, correction = minDistance - distance;
                pos1.x += dx * inverseDistance * correction;
                pos1.y += dy * inverseDistance * correction;
            }
            else {
                const direction = (p1.id + p2.id) % engine.double === engine.minCount ? engine.identity : -engine.identity;
                pos1.x += direction * minDistance;
            }
        }
        #queryNeighbors(container, particle, radius, maxNeighbors) {
            this.#neighbors.length = 0;
            if (radius <= engine.minRadius || maxNeighbors <= engine.minCount) {
                return;
            }
            container.particles.grid.queryCircle(particle.getPosition(), radius, this.#isNeighbor, this.#neighbors);
        }
    }

    const minAbsorbAmount = 0;
    function updateAbsorb(p1, r1, p2, r2, delta, pixelRatio) {
        if (!p1.options.collisions || !p2.options.collisions) {
            return;
        }
        const absorbSpeed = p1.options.collisions.absorb.speed, shrinkAmount = engine.clamp(absorbSpeed * delta.factor, minAbsorbAmount, r2);
        p1.size.value = Math.sqrt(r1 * r1 + shrinkAmount * shrinkAmount);
        p2.size.value -= shrinkAmount;
        if (p2.size.value <= pixelRatio) {
            p2.size.value = 0;
            p2.destroy();
        }
    }
    function absorb(p1, p2, delta, pixelRatio) {
        const r1 = p1.getRadius(), r2 = p2.getRadius();
        if (!r1 && r2) {
            p1.destroy();
        }
        else if (r1 && !r2) {
            p2.destroy();
        }
        else if (r1 && r2) {
            if (r1 >= r2) {
                updateAbsorb(p1, r1, p2, r2, delta, pixelRatio);
            }
            else {
                updateAbsorb(p2, r2, p1, r1, delta, pixelRatio);
            }
        }
    }

    const energyCorrectionMinRatio = 1e-6, energyDriftThreshold = 1e-4, correctionFactorNeutral = 1, fixBounceSpeed = (p) => {
        if (!p.options.collisions) {
            return;
        }
        p.collisionMaxSpeed ??= engine.getRangeValue(p.options.collisions.maxSpeed);
        const maxSpeed = p.collisionMaxSpeed;
        if (p.velocity.getLengthSq() > maxSpeed * Math.abs(maxSpeed)) {
            p.velocity.length = maxSpeed;
        }
    };
    function bounce(p1, p2) {
        const m1 = p1.getMass(), m2 = p2.getMass(), keBefore = m1 * p1.velocity.getLengthSq() + m2 * p2.velocity.getLengthSq();
        engine.circleBounce(engine.circleBounceDataFromParticle(p1), engine.circleBounceDataFromParticle(p2));
        const speed1SqAfter = p1.velocity.getLengthSq(), speed2SqAfter = p2.velocity.getLengthSq(), keAfter = m1 * speed1SqAfter + m2 * speed2SqAfter;
        if (keAfter > keBefore * energyCorrectionMinRatio) {
            const correctionFactor = Math.sqrt(keBefore / keAfter);
            if (Math.abs(correctionFactor - correctionFactorNeutral) > energyDriftThreshold) {
                p1.velocity.length = Math.sqrt(speed1SqAfter) * correctionFactor;
                p2.velocity.length = Math.sqrt(speed2SqAfter) * correctionFactor;
            }
        }
        fixBounceSpeed(p1);
        fixBounceSpeed(p2);
    }

    function destroy(p1, p2) {
        if (!p1.unbreakable && !p2.unbreakable) {
            bounce(p1, p2);
        }
        const p1Radius = p1.getRadius(), p2Radius = p2.getRadius();
        if (!p1Radius && p2Radius) {
            p1.destroy();
        }
        else if (p1Radius && !p2Radius) {
            p2.destroy();
        }
        else if (p1Radius && p2Radius) {
            const deleteP = p1.getRadius() >= p2.getRadius() ? p2 : p1;
            deleteP.destroy();
        }
    }

    function resolveCollision(p1, p2, delta, pixelRatio) {
        if (!p1.options.collisions || !p2.options.collisions) {
            return;
        }
        switch (p1.options.collisions.mode) {
            case CollisionMode.absorb: {
                absorb(p1, p2, delta, pixelRatio);
                break;
            }
            case CollisionMode.bounce: {
                bounce(p1, p2);
                break;
            }
            case CollisionMode.destroy: {
                destroy(p1, p2);
                break;
            }
            case CollisionMode.fluid: {
                break;
            }
        }
    }

    class Collider extends pluginInteractivity.ParticlesInteractorBase {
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
                const fluidRadius = engine.getRangeValue(collisions.fluid.radius);
                if (fluidRadius > this.#maxDistance) {
                    this.#maxDistance = fluidRadius;
                }
                this.#fluidSolver.solve(this.container, p1);
                return;
            }
            const container = this.container, pos1 = p1.getPosition(), radius1 = p1.getRadius(), query = container.particles.grid.queryCircle(pos1, radius1 * engine.double);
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
                if (engine.getDistanceSq(pos1, pos2) > contactDistance * contactDistance) {
                    continue;
                }
                resolveCollision(p1, p2, delta, container.retina.pixelRatio);
            }
        }
        isEnabled(particle) {
            return !!particle.options.collisions?.enable;
        }
        loadParticlesOptions(options, ...sources) {
            engine.loadOptionProperty(options, "collisions", Collisions, ...sources);
        }
        reset(_interactivityData, _particle) {
        }
    }

    const ErrorCodes = {
        overlapNotPlaced: "TSP-4001",
    };

    const ErrorMessages = {
        [ErrorCodes.overlapNotPlaced]: "Particle is overlapping and can't be placed",
    };

    class OverlapPlugin {
        id = "overlap";
        async getPlugin(container) {
            const { OverlapPluginInstance } = await Promise.resolve().then(function () { return OverlapPluginInstance$1; });
            return new OverlapPluginInstance(container);
        }
        loadOptions() {
        }
        needsPlugin() {
            return true;
        }
    }

    async function loadParticlesCollisionsInteraction(engine$1) {
        engine$1.checkVersion("4.6.0");
        if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
            engine.addErrorMessages(ErrorMessages);
        }
        await engine$1.pluginManager.register((e) => {
            pluginInteractivity.ensureInteractivityPluginLoaded(e);
            e.pluginManager.addPlugin(new OverlapPlugin());
            e.pluginManager.addInteractor?.("particlesCollisions", container => {
                return Promise.resolve(new Collider(container));
            });
        });
    }

    const globalObject = globalThis;
    globalObject.__tsParticlesInternals = globalObject.__tsParticlesInternals ?? {};
    globalObject.loadParticlesCollisionsInteraction = loadParticlesCollisionsInteraction;

    const minRetries = 0;
    class OverlapPluginInstance {
        #container;
        constructor(container) {
            this.#container = container;
        }
        checkParticlePosition(particle, position, tryCount) {
            return !this.#hasOverlaps(particle, position, tryCount);
        }
        #hasOverlaps(particle, pos, tryCount) {
            const collisionsOptions = particle.options.collisions;
            if (!collisionsOptions?.enable) {
                return false;
            }
            const overlapOptions = collisionsOptions.overlap;
            if (overlapOptions.enable) {
                return false;
            }
            const retries = overlapOptions.retries;
            if (retries >= minRetries && tryCount > retries) {
                throw new Error(engine.getErrorMessage(ErrorCodes.overlapNotPlaced));
            }
            return !!this.#container.particles.find(p => {
                const radius = particle.getRadius() + p.getRadius();
                return radius > 0 && engine.getDistanceSq(pos, p.position) < radius * radius;
            });
        }
    }

    var OverlapPluginInstance$1 = /*#__PURE__*/Object.freeze({
        __proto__: null,
        OverlapPluginInstance: OverlapPluginInstance
    });

    exports.loadParticlesCollisionsInteraction = loadParticlesCollisionsInteraction;

})(g.__tsParticlesInternals.interactions.particlesCollisions = g.__tsParticlesInternals.interactions.particlesCollisions || {}, g.__tsParticlesInternals.engine, g.__tsParticlesInternals.plugins.interactivity);
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : self);

Object.assign(globalThis.window || globalThis, { loadParticlesCollisionsInteraction: (globalThis.__tsParticlesInternals.interactions.particlesCollisions || {}).loadParticlesCollisionsInteraction });
