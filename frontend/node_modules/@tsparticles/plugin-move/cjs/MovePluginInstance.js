"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MovePluginInstance = void 0;
const engine_1 = require("@tsparticles/engine");
const Utils_js_1 = require("./Utils.js");
const defaultSizeFactor = 1;
class MovePluginInstance {
    availablePathGenerators;
    pathGenerators;
    #container;
    #pluginManager;
    constructor(pluginManager, container) {
        this.#pluginManager = pluginManager;
        this.#container = container;
        this.availablePathGenerators = new Map();
        this.pathGenerators = new Map();
    }
    destroy() {
        this.availablePathGenerators = new Map();
        this.pathGenerators = new Map();
    }
    isEnabled(particle) {
        return !particle.destroyed && particle.options.move.enable;
    }
    particleCreated(particle) {
        const options = particle.options, moveOptions = options.move, gravityOptions = moveOptions.gravity, pathOptions = moveOptions.path;
        particle.moveDecay = engine_1.decayOffset - (0, engine_1.getRangeValue)(moveOptions.decay);
        particle.pathDelay = (0, engine_1.getRangeValue)(pathOptions.delay.value) * engine_1.millisecondsToSeconds;
        if (pathOptions.generator) {
            let pathGenerator = this.pathGenerators.get(pathOptions.generator);
            if (!pathGenerator) {
                pathGenerator = this.availablePathGenerators.get(pathOptions.generator);
                if (pathGenerator) {
                    this.pathGenerators.set(pathOptions.generator, pathGenerator);
                    pathGenerator.init();
                }
            }
            particle.pathGenerator = pathGenerator;
        }
        particle.gravity = {
            enable: gravityOptions.enable,
            acceleration: (0, engine_1.getRangeValue)(gravityOptions.acceleration),
            inverse: gravityOptions.inverse,
        };
        (0, Utils_js_1.initSpin)(this.#container, particle);
    }
    particleDestroyed(particle) {
        const pathGenerator = particle.pathGenerator;
        pathGenerator?.reset(particle);
    }
    particleUpdate(particle, delta) {
        const particleOptions = particle.options, moveOptions = particleOptions.move;
        if (!moveOptions.enable) {
            return;
        }
        const container = this.#container, slowFactor = (0, Utils_js_1.getProximitySpeedFactor)(particle), reduceFactor = container.retina.reduceFactor, baseSpeed = particle.retina.moveSpeed, moveDrift = particle.retina.moveDrift, maxSize = particle.size.max, sizeFactor = moveOptions.size ? particle.getRadius() / maxSize : defaultSizeFactor, moveSpeed = baseSpeed * sizeFactor * slowFactor * engine_1.half, maxSpeed = particle.retina.maxSpeed;
        if (moveOptions.spin.enable) {
            (0, Utils_js_1.spin)(container, particle, moveSpeed * (delta.factor || engine_1.identity), reduceFactor);
        }
        else {
            (0, Utils_js_1.move)(particle, moveOptions, moveSpeed, maxSpeed, moveDrift, reduceFactor, delta);
        }
        (0, Utils_js_1.applyDistance)(particle);
    }
    preInit() {
        return this.#init();
    }
    redrawInit() {
        return this.#init();
    }
    update() {
        for (const pathGenerator of this.pathGenerators.values()) {
            pathGenerator.update();
        }
    }
    async #init() {
        const pluginManager = this.#pluginManager;
        if (!pluginManager.initializers.pathGenerators) {
            return;
        }
        this.availablePathGenerators = await (0, engine_1.getItemMapFromInitializer)(this.#container, pluginManager.initializers.pathGenerators);
        this.pathGenerators = new Map();
        for (const pathGenerator of this.pathGenerators.values()) {
            pathGenerator.init();
        }
    }
}
exports.MovePluginInstance = MovePluginInstance;
