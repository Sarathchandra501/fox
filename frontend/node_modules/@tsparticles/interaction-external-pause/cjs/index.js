"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadExternalPauseInteraction = loadExternalPauseInteraction;
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const Pauser_js_1 = require("./Pauser.js");
async function loadExternalPauseInteraction(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register((e) => {
        (0, plugin_interactivity_1.ensureInteractivityPluginLoaded)(e);
        e.pluginManager.addInteractor?.("externalPause", container => {
            return Promise.resolve(new Pauser_js_1.Pauser(container));
        });
    });
}
