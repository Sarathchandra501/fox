"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OverlapPlugin = void 0;
class OverlapPlugin {
    id = "overlap";
    async getPlugin(container) {
        const { OverlapPluginInstance } = await import("./OverlapPluginInstance.js");
        return new OverlapPluginInstance(container);
    }
    loadOptions() {
    }
    needsPlugin() {
        return true;
    }
}
exports.OverlapPlugin = OverlapPlugin;
