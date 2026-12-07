"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InteractivityPlugin = void 0;
const engine_1 = require("@tsparticles/engine");
const Interactivity_js_1 = require("./Options/Classes/Interactivity.js");
class InteractivityPlugin {
    id = "interactivity";
    #pluginManager;
    constructor(pluginManager) {
        this.#pluginManager = pluginManager;
    }
    async getPlugin(container) {
        const { InteractivityPluginInstance } = await import("./InteractivityPluginInstance.js");
        return new InteractivityPluginInstance(this.#pluginManager, container);
    }
    loadOptions(container, options, source) {
        if (!this.needsPlugin()) {
            return;
        }
        let interactivityOptions = options.interactivity;
        if (!interactivityOptions?.load) {
            options.interactivity = interactivityOptions = new Interactivity_js_1.Interactivity(container);
        }
        interactivityOptions.load(source?.interactivity);
        const interactors = container.interactionManager?.interactors;
        if (!interactors) {
            return;
        }
        for (const interactor of interactors) {
            if (interactor.loadOptions) {
                interactor.loadOptions(options, source);
            }
        }
    }
    loadParticlesOptions(container, options, source) {
        if (source?.interactivity) {
            options.interactivity = (0, engine_1.deepExtend)({}, source.interactivity);
        }
        const interactors = container.interactionManager?.interactors;
        if (!interactors) {
            return;
        }
        for (const interactor of interactors) {
            interactor.loadParticlesOptions?.(options, source);
        }
    }
    needsPlugin() {
        return true;
    }
}
exports.InteractivityPlugin = InteractivityPlugin;
