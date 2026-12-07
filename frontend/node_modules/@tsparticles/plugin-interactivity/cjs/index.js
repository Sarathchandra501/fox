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
exports.loadInteractivityPlugin = loadInteractivityPlugin;
exports.ensureInteractivityPluginLoaded = ensureInteractivityPluginLoaded;
const engine_1 = require("@tsparticles/engine");
const ErrorCodes_js_1 = require("./ErrorCodes.js");
const ErrorMessages_js_1 = require("./ErrorMessages.js");
const InteractivityPlugin_js_1 = require("./InteractivityPlugin.js");
async function loadInteractivityPlugin(engine) {
    engine.checkVersion("4.6.0");
    if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
        (0, engine_1.addErrorMessages)(ErrorMessages_js_1.ErrorMessages);
    }
    await engine.pluginManager.register(e => {
        const interactivityEngine = e, interactivityPluginManager = interactivityEngine.pluginManager;
        interactivityPluginManager.addPlugin(new InteractivityPlugin_js_1.InteractivityPlugin(interactivityPluginManager));
        interactivityPluginManager.initializers.interactors ??= new Map();
        interactivityPluginManager.addInteractor = (name, interactorInitializer) => {
            if (interactivityPluginManager.initialized) {
                return;
            }
            interactivityPluginManager.initializers.interactors ??= new Map();
            interactivityPluginManager.initializers.interactors.set(name, interactorInitializer);
        };
        interactivityPluginManager.setOnClickHandler = (callback) => {
            const { items } = interactivityEngine;
            if (!items.length) {
                throw new Error((0, engine_1.getErrorMessage)(ErrorCodes_js_1.ErrorCodes.interactivityClickHandlerNotSet));
            }
            items.forEach(item => {
                const interactivityContainer = item;
                interactivityContainer.addClickHandler?.(callback);
            });
        };
    });
}
function ensureInteractivityPluginLoaded(e) {
    if (!e.pluginManager.addInteractor) {
        throw new Error((0, engine_1.getErrorMessage)(ErrorCodes_js_1.ErrorCodes.interactivityPluginNotLoaded));
    }
}
__exportStar(require("./BaseClasses/ExternalInteractorBase.js"), exports);
__exportStar(require("./BaseClasses/ParticlesInteractorBase.js"), exports);
__exportStar(require("./InteractivityConstants.js"), exports);
__exportStar(require("./Enums/DivType.js"), exports);
__exportStar(require("./Enums/InteractivityDetect.js"), exports);
__exportStar(require("./Enums/InteractorType.js"), exports);
__exportStar(require("./utils.js"), exports);
__exportStar(require("./Options/Classes/Events/DivEvent.js"), exports);
__exportStar(require("./Options/Classes/Modes/Modes.js"), exports);
