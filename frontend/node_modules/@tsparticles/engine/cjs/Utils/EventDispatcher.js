"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventDispatcher = void 0;
const Constants_js_1 = require("../Core/Utils/Constants.js");
class EventDispatcher {
    #listeners;
    constructor() {
        this.#listeners = new Map();
    }
    addEventListener(type, listener) {
        this.removeEventListener(type, listener);
        const arr = this.#listeners.get(type);
        this.#listeners.set(type, arr ? [...arr, listener] : [listener]);
    }
    dispatchEvent(type, args) {
        const listeners = this.#listeners.get(type);
        listeners?.forEach(handler => {
            handler(args);
        });
    }
    hasEventListener(type) {
        return !!this.#listeners.get(type);
    }
    removeAllEventListeners(type) {
        if (!type) {
            this.#listeners = new Map();
        }
        else {
            this.#listeners.delete(type);
        }
    }
    removeEventListener(type, listener) {
        const arr = this.#listeners.get(type);
        if (!arr) {
            return;
        }
        const length = arr.length, idx = arr.indexOf(listener);
        if (idx < Constants_js_1.minIndex) {
            return;
        }
        if (length === Constants_js_1.deleteCount) {
            this.#listeners.delete(type);
        }
        else {
            this.#listeners.set(type, [...arr.slice(Constants_js_1.minIndex, idx), ...arr.slice(idx + Constants_js_1.deleteCount)]);
        }
    }
}
exports.EventDispatcher = EventDispatcher;
