"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadParticlesOptions = loadParticlesOptions;
const ParticlesOptions_js_1 = require("../Options/Classes/Particles/ParticlesOptions.js");
const OptionLoader_js_1 = require("./OptionLoader.js");
function loadParticlesOptions(pluginManager, container, ...sourceOptionsArr) {
    const options = new ParticlesOptions_js_1.ParticlesOptions(pluginManager, container);
    (0, OptionLoader_js_1.loadOptions)(options, ...sourceOptionsArr);
    return options;
}
