"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadExternalConnectInteraction = loadExternalConnectInteraction;
const plugin_interactivity_1 = require("@tsparticles/plugin-interactivity");
const Connector_js_1 = require("./Connector.js");
async function loadExternalConnectInteraction(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register((e) => {
        (0, plugin_interactivity_1.ensureInteractivityPluginLoaded)(e);
        e.pluginManager.addInteractor?.("externalConnect", container => {
            return Promise.resolve(new Connector_js_1.Connector(container));
        });
    });
}
__exportStar(require("./Options/Classes/Connect.js"), exports);
__exportStar(require("./Options/Classes/ConnectLinks.js"), exports);
