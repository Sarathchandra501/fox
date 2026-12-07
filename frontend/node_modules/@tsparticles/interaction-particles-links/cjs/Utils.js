"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLinkKey = getLinkKey;
exports.setLinkFrequency = setLinkFrequency;
const engine_1 = require("@tsparticles/engine");
function getLinkKey(ids) {
    return [...ids].sort((a, b) => a - b).join("_");
}
function setLinkFrequency(particles, dictionary) {
    const key = getLinkKey(particles.map(t => t.id));
    let res = dictionary.get(key);
    if (res === undefined) {
        res = (0, engine_1.getRandom)();
        dictionary.set(key, res);
    }
    return res;
}
