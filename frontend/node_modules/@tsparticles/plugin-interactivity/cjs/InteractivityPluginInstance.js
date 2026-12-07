"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InteractivityPluginInstance = void 0;
const InteractionManager_js_1 = require("./InteractionManager.js");
const Interactivity_js_1 = require("./Options/Classes/Interactivity.js");
class InteractivityPluginInstance {
    #container;
    constructor(pluginManager, container) {
        container.addClickHandler = (callback) => {
            container.interactionManager?.addClickHandler(callback);
        };
        container.interactionManager = new InteractionManager_js_1.InteractionManager(pluginManager, container);
        this.#container = container;
    }
    addClickHandler(callback) {
        this.#container.interactionManager?.addClickHandler(callback);
    }
    clearClickHandlers() {
        this.#container.interactionManager?.clearClickHandlers();
    }
    destroy() {
        this.clearClickHandlers();
    }
    particleCreated(particle) {
        const interactivityParticle = particle, container = this.#container, interactivity = new Interactivity_js_1.Interactivity(container);
        interactivity.load(container.actualOptions.interactivity);
        interactivity.load(interactivityParticle.options.interactivity);
        interactivityParticle.interactivity = interactivity;
    }
    particleReset(particle) {
        this.#container.interactionManager?.reset(particle);
    }
    postParticleUpdate(particle, delta) {
        this.#container.interactionManager?.particlesInteract(particle, delta);
    }
    postUpdate(delta) {
        const container = this.#container;
        container.interactionManager?.externalInteract(delta);
        container.interactionManager?.updateMaxDistance();
    }
    async preInit() {
        const container = this.#container;
        await container.interactionManager?.initInteractors();
        container.interactionManager?.init();
    }
    async redrawInit() {
        const container = this.#container;
        await container.interactionManager?.initInteractors();
        container.interactionManager?.init();
    }
    start() {
        const container = this.#container;
        container.interactionManager?.addListeners();
        container.interactionManager?.startObserving();
        return Promise.resolve();
    }
    stop() {
        this.#container.interactionManager?.removeListeners();
        this.#container.interactionManager?.stopObserving();
    }
}
exports.InteractivityPluginInstance = InteractivityPluginInstance;
