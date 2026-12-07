(function(g){g.__tsParticlesInternals=g.__tsParticlesInternals||{};g.__tsParticlesInternals.bundles=g.__tsParticlesInternals.bundles||{};g.__tsParticlesInternals.effects=g.__tsParticlesInternals.effects||{};g.__tsParticlesInternals.engine=g.__tsParticlesInternals.engine||{};g.__tsParticlesInternals.interactions=g.__tsParticlesInternals.interactions||{};g.__tsParticlesInternals.palettes=g.__tsParticlesInternals.palettes||{};g.__tsParticlesInternals.paths=g.__tsParticlesInternals.paths||{};g.__tsParticlesInternals.plugins=g.__tsParticlesInternals.plugins||{};g.__tsParticlesInternals.plugins=g.__tsParticlesInternals.plugins||{};g.__tsParticlesInternals.plugins.emittersShapes=g.__tsParticlesInternals.plugins.emittersShapes||{};g.__tsParticlesInternals.presets=g.__tsParticlesInternals.presets||{};g.__tsParticlesInternals.shapes=g.__tsParticlesInternals.shapes||{};g.__tsParticlesInternals.updaters=g.__tsParticlesInternals.updaters||{};g.__tsParticlesInternals.utils=g.__tsParticlesInternals.utils||{};g.__tsParticlesInternals.canvas=g.__tsParticlesInternals.canvas||{};g.__tsParticlesInternals.canvas=g.__tsParticlesInternals.canvas||{};g.__tsParticlesInternals.canvas.utils=g.__tsParticlesInternals.canvas.utils||{};g.__tsParticlesInternals.path=g.__tsParticlesInternals.path||{};g.__tsParticlesInternals.path=g.__tsParticlesInternals.path||{};g.__tsParticlesInternals.path.utils=g.__tsParticlesInternals.path.utils||{};var __tsProxyFactory=typeof Proxy!=="undefined"?function(obj){return new Proxy(obj,{get:function(target,key){if(!(key in target)){target[key]={};}return target[key];}});}:function(obj){return obj;};g.__tsParticlesInternals.bundles=__tsProxyFactory(g.__tsParticlesInternals.bundles);g.__tsParticlesInternals.effects=__tsProxyFactory(g.__tsParticlesInternals.effects);g.__tsParticlesInternals.interactions=__tsProxyFactory(g.__tsParticlesInternals.interactions);g.__tsParticlesInternals.palettes=__tsProxyFactory(g.__tsParticlesInternals.palettes);g.__tsParticlesInternals.paths=__tsProxyFactory(g.__tsParticlesInternals.paths);g.__tsParticlesInternals.plugins=__tsProxyFactory(g.__tsParticlesInternals.plugins);g.__tsParticlesInternals.plugins.emittersShapes=__tsProxyFactory(g.__tsParticlesInternals.plugins.emittersShapes);g.__tsParticlesInternals.presets=__tsProxyFactory(g.__tsParticlesInternals.presets);g.__tsParticlesInternals.shapes=__tsProxyFactory(g.__tsParticlesInternals.shapes);g.__tsParticlesInternals.updaters=__tsProxyFactory(g.__tsParticlesInternals.updaters);g.__tsParticlesInternals.utils=__tsProxyFactory(g.__tsParticlesInternals.utils);g.__tsParticlesInternals.canvas=__tsProxyFactory(g.__tsParticlesInternals.canvas);g.__tsParticlesInternals.path=__tsProxyFactory(g.__tsParticlesInternals.path);})(typeof globalThis!=="undefined"?globalThis:typeof window!=="undefined"?window:this);
(function (g) {
/* Updater v4.6.0 */
g.__tsParticlesInternals = g.__tsParticlesInternals || {};
g.__tsParticlesInternals.updaters = g.__tsParticlesInternals.updaters || {};
(function (exports, engine) {
    'use strict';

    const boundsMin = 0;
    const bounceAxisConfigs = {
        [engine.OutModeDirection.left]: {
            axis: "x",
            canvas: "width",
            bounce: "horizontal",
            negativeEdge: "right",
            positiveEdge: "left",
            negative: true,
        },
        [engine.OutModeDirection.right]: {
            axis: "x",
            canvas: "width",
            bounce: "horizontal",
            negativeEdge: "right",
            positiveEdge: "left",
            negative: false,
        },
        [engine.OutModeDirection.top]: {
            axis: "y",
            canvas: "height",
            bounce: "vertical",
            negativeEdge: "bottom",
            positiveEdge: "top",
            negative: true,
        },
        [engine.OutModeDirection.bottom]: {
            axis: "y",
            canvas: "height",
            bounce: "vertical",
            negativeEdge: "bottom",
            positiveEdge: "top",
            negative: false,
        },
    };
    function bounce(data) {
        if ((data.outMode !== engine.OutMode.bounce && data.outMode !== engine.OutMode.split) || !(data.direction in bounceAxisConfigs)) {
            return;
        }
        const config = bounceAxisConfigs[data.direction], bounds = data.bounds, canvasDim = data.canvasSize[config.canvas], position = data.particle.position, velocity = data.particle.velocity[config.axis];
        if (config.negative && bounds[config.negativeEdge] < boundsMin) {
            position[config.axis] = data.size + data.offset[config.axis];
        }
        else if (!config.negative && bounds[config.positiveEdge] > canvasDim) {
            position[config.axis] = canvasDim - data.size - data.offset[config.axis];
        }
        if (data.outOfCanvas &&
            ((config.negative && velocity < engine.minVelocity) || (!config.negative && velocity > engine.minVelocity))) {
            data.particle.velocity[config.axis] *= -engine.getRangeValue(data.particle.options.bounce[config.bounce].value);
        }
        else {
            return;
        }
        const minPos = data.offset[config.axis] + data.size;
        position[config.axis] = config.negative ? minPos : canvasDim - minPos;
        if (data.outMode === engine.OutMode.split) {
            data.particle.destroy();
        }
    }

    class BounceOutMode {
        modes;
        #container;
        #particleBouncePlugins;
        constructor(container) {
            this.#container = container;
            this.modes = [
                engine.OutMode.bounce,
                engine.OutMode.split,
            ];
            this.#particleBouncePlugins = container.plugins.filter(p => !!p.particleBounce);
        }
        update(particle, direction, delta, outMode) {
            if (!this.modes.includes(outMode)) {
                return;
            }
            for (const plugin of this.#particleBouncePlugins) {
                if (plugin.particleBounce?.(particle, delta, direction)) {
                    return;
                }
            }
            const pos = particle.getPosition(), offset = particle.offset, size = particle.getRadius(), bounds = engine.calculateBounds(pos, size), canvasSize = this.#container.canvas.size, outOfCanvas = !particle.isInsideCanvasForOutMode(outMode, direction);
            bounce({ particle, outMode, direction, bounds, canvasSize, offset, outOfCanvas, size });
        }
    }

    class DestroyOutMode {
        modes;
        constructor(_container) {
            this.modes = [engine.OutMode.destroy];
        }
        update(particle, direction, _delta, outMode) {
            if (!this.modes.includes(outMode)) {
                return;
            }
            switch (particle.outType) {
                case engine.ParticleOutType.normal:
                case engine.ParticleOutType.outside:
                    if (particle.isInsideCanvasForOutMode(outMode, direction)) {
                        return;
                    }
                    break;
                case engine.ParticleOutType.inside: {
                    const dx = particle.position.x - particle.moveCenter.x, dy = particle.position.y - particle.moveCenter.y, { x: vx, y: vy } = particle.velocity;
                    if ((vx < engine.minVelocity && dx > particle.moveCenter.radius) ||
                        (vy < engine.minVelocity && dy > particle.moveCenter.radius) ||
                        (vx >= engine.minVelocity && dx < -particle.moveCenter.radius) ||
                        (vy >= engine.minVelocity && dy < -particle.moveCenter.radius)) {
                        return;
                    }
                    break;
                }
            }
            particle.destroy(true);
        }
    }

    class NoneOutMode {
        modes;
        #container;
        constructor(container) {
            this.#container = container;
            this.modes = [engine.OutMode.none];
        }
        update(particle, direction, _delta, outMode) {
            if (!this.modes.includes(outMode)) {
                return;
            }
            if ((particle.options.move.distance.horizontal &&
                (direction === engine.OutModeDirection.left || direction === engine.OutModeDirection.right)) ??
                (particle.options.move.distance.vertical &&
                    (direction === engine.OutModeDirection.top || direction === engine.OutModeDirection.bottom))) {
                return;
            }
            const gravityOptions = particle.options.move.gravity, container = this.#container, canvasSize = container.canvas.size, pRadius = particle.getRadius();
            if (!gravityOptions.enable) {
                if ((particle.velocity.y > engine.minVelocity && particle.position.y <= canvasSize.height + pRadius) ||
                    (particle.velocity.y < engine.minVelocity && particle.position.y >= -pRadius) ||
                    (particle.velocity.x > engine.minVelocity && particle.position.x <= canvasSize.width + pRadius) ||
                    (particle.velocity.x < engine.minVelocity && particle.position.x >= -pRadius)) {
                    return;
                }
                if (!engine.isPointInside(particle.position, container.canvas.size, engine.originPoint, pRadius, direction)) {
                    particle.destroy();
                }
            }
            else {
                const position = particle.position;
                if ((!gravityOptions.inverse &&
                    position.y > canvasSize.height + pRadius &&
                    direction === engine.OutModeDirection.bottom) ||
                    (gravityOptions.inverse && position.y < -pRadius && direction === engine.OutModeDirection.top)) {
                    particle.destroy();
                }
            }
        }
    }

    const updateVector = engine.Vector.origin;
    class OutOutMode {
        modes;
        #container;
        constructor(container) {
            this.#container = container;
            this.modes = [engine.OutMode.out];
        }
        update(particle, direction, _delta, outMode) {
            if (!this.modes.includes(outMode)) {
                return;
            }
            const container = this.#container;
            if (particle.outType === engine.ParticleOutType.inside) {
                this.#applyOutModeInside(particle, container);
            }
            else {
                if (particle.isInsideCanvasForOutMode(outMode, direction)) {
                    return;
                }
                if (particle.outType === engine.ParticleOutType.outside) {
                    this.#applyParticleModeOutside(particle);
                }
                else {
                    this.#applyOutModeNormal(particle, container, direction);
                }
            }
        }
        #applyOutModeInside(particle, container) {
            const { x: vx, y: vy } = particle.velocity;
            updateVector.setTo(engine.originPoint);
            updateVector.length = particle.moveCenter.radius;
            updateVector.angle = particle.velocity.angle + Math.PI;
            updateVector.addTo(particle.moveCenter);
            const dx = particle.position.x - updateVector.x, dy = particle.position.y - updateVector.y;
            if ((vx <= engine.minVelocity && dx >= engine.minDistance) ||
                (vy <= engine.minVelocity && dy >= engine.minDistance) ||
                (vx >= engine.minVelocity && dx <= engine.minDistance) ||
                (vy >= engine.minVelocity && dy <= engine.minDistance)) {
                return;
            }
            particle.position.x = Math.floor(engine.randomInRangeValue({
                min: 0,
                max: container.canvas.size.width,
            }));
            particle.position.y = Math.floor(engine.randomInRangeValue({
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
            }, nextBounds = engine.calculateBounds(particle.position, sizeValue);
            if (direction === engine.OutModeDirection.right && nextBounds.left > canvasSize.width + particle.offset.x) {
                particle.position.x = newPos.left;
                particle.initialPosition.x = particle.position.x;
                if (!warp) {
                    particle.position.y = engine.getRandom() * canvasSize.height;
                    particle.initialPosition.y = particle.position.y;
                }
                particle.justWarped = true;
            }
            else if (direction === engine.OutModeDirection.left && nextBounds.right < -particle.offset.x) {
                particle.position.x = newPos.right;
                particle.initialPosition.x = particle.position.x;
                if (!warp) {
                    particle.position.y = engine.getRandom() * canvasSize.height;
                    particle.initialPosition.y = particle.position.y;
                }
                particle.justWarped = true;
            }
            if (direction === engine.OutModeDirection.bottom && nextBounds.top > canvasSize.height + particle.offset.y) {
                if (!warp) {
                    particle.position.x = engine.getRandom() * canvasSize.width;
                    particle.initialPosition.x = particle.position.x;
                }
                particle.position.y = newPos.top;
                particle.initialPosition.y = particle.position.y;
                particle.justWarped = true;
            }
            else if (direction === engine.OutModeDirection.top && nextBounds.bottom < -particle.offset.y) {
                if (!warp) {
                    particle.position.x = engine.getRandom() * canvasSize.width;
                    particle.initialPosition.x = particle.position.x;
                }
                particle.position.y = newPos.bottom;
                particle.initialPosition.y = particle.position.y;
                particle.justWarped = true;
            }
        }
        #applyParticleModeOutside(particle) {
            particle.position.x =
                Math.floor(engine.randomInRangeValue({
                    min: -particle.moveCenter.radius,
                    max: particle.moveCenter.radius,
                })) + particle.moveCenter.x;
            particle.position.y =
                Math.floor(engine.randomInRangeValue({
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

    const checkOutMode = (outModes, outMode) => {
        return (outModes.default === outMode ||
            outModes.bottom === outMode ||
            outModes.left === outMode ||
            outModes.right === outMode ||
            outModes.top === outMode);
    };
    class OutOfCanvasUpdater {
        updaters;
        #container;
        constructor(container) {
            this.#container = container;
            this.updaters = new Map();
        }
        init(particle) {
            this.#addUpdaterIfMissing(particle, engine.OutMode.bounce, container => new BounceOutMode(container));
            this.#addUpdaterIfMissing(particle, engine.OutMode.out, container => new OutOutMode(container));
            this.#addUpdaterIfMissing(particle, engine.OutMode.destroy, container => new DestroyOutMode(container));
            this.#addUpdaterIfMissing(particle, engine.OutMode.none, container => new NoneOutMode(container));
        }
        isEnabled(particle) {
            return !particle.destroyed && !particle.spawning;
        }
        update(particle, delta) {
            const outModes = particle.options.move.outModes;
            particle.justWarped = false;
            this.#updateOutMode(particle, delta, outModes.bottom ?? outModes.default, engine.OutModeDirection.bottom);
            this.#updateOutMode(particle, delta, outModes.left ?? outModes.default, engine.OutModeDirection.left);
            this.#updateOutMode(particle, delta, outModes.right ?? outModes.default, engine.OutModeDirection.right);
            this.#updateOutMode(particle, delta, outModes.top ?? outModes.default, engine.OutModeDirection.top);
        }
        #addUpdaterIfMissing(particle, outMode, getUpdater) {
            const outModes = particle.options.move.outModes;
            if (!this.updaters.has(outMode) && checkOutMode(outModes, outMode)) {
                this.updaters.set(outMode, getUpdater(this.#container));
            }
        }
        #updateOutMode(particle, delta, outMode, direction) {
            for (const updater of this.updaters.values()) {
                updater.update(particle, direction, delta, outMode);
            }
        }
    }

    async function loadOutModesUpdater(engine) {
        engine.checkVersion("4.6.0");
        await engine.pluginManager.register(e => {
            e.pluginManager.addParticleUpdater("outModes", container => {
                return Promise.resolve(new OutOfCanvasUpdater(container));
            });
        });
    }

    const globalObject = globalThis;
    globalObject.__tsParticlesInternals = globalObject.__tsParticlesInternals ?? {};
    globalObject.loadOutModesUpdater = loadOutModesUpdater;

    exports.loadOutModesUpdater = loadOutModesUpdater;

})(g.__tsParticlesInternals.updaters.outModes = g.__tsParticlesInternals.updaters.outModes || {}, g.__tsParticlesInternals.engine);
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : self);

Object.assign(globalThis.window || globalThis, { loadOutModesUpdater: (globalThis.__tsParticlesInternals.updaters.outModes || {}).loadOutModesUpdater });
