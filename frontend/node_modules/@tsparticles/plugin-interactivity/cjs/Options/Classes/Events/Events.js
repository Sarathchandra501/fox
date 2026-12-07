"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Events = void 0;
const engine_1 = require("@tsparticles/engine");
const ClickEvent_js_1 = require("./ClickEvent.js");
const DivEvent_js_1 = require("./DivEvent.js");
const HoverEvent_js_1 = require("./HoverEvent.js");
class Events {
    onClick = new ClickEvent_js_1.ClickEvent();
    onDiv = new DivEvent_js_1.DivEvent();
    onHover = new HoverEvent_js_1.HoverEvent();
    load(data) {
        if ((0, engine_1.isNull)(data)) {
            return;
        }
        this.onClick.load(data.onClick);
        const onDiv = data.onDiv;
        if (onDiv !== undefined) {
            this.onDiv = (0, engine_1.executeOnSingleOrMultiple)(onDiv, t => {
                const tmp = new DivEvent_js_1.DivEvent();
                tmp.load(t);
                return tmp;
            });
        }
        this.onHover.load(data.onHover);
    }
}
exports.Events = Events;
