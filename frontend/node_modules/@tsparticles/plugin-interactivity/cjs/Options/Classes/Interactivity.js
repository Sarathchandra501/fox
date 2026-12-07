"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Interactivity = void 0;
const engine_1 = require("@tsparticles/engine");
const Events_js_1 = require("./Events/Events.js");
const InteractivityDetect_js_1 = require("../../Enums/InteractivityDetect.js");
const Modes_js_1 = require("./Modes/Modes.js");
class Interactivity {
    detectsOn = InteractivityDetect_js_1.InteractivityDetect.window;
    events = new Events_js_1.Events();
    modes;
    constructor(container) {
        this.modes = new Modes_js_1.Modes(container);
    }
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        const detectsOn = data.detectsOn;
        if (detectsOn !== undefined) {
            this.detectsOn = detectsOn;
        }
        this.events.load(data.events);
        this.modes.load(data.modes);
    }
}
exports.Interactivity = Interactivity;
