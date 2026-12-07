"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LinksPlugin = void 0;
class LinksPlugin {
    id = "links";
    #pluginManager;
    constructor(pluginManager) {
        this.#pluginManager = pluginManager;
    }
    async getPlugin(container) {
        const { LinkInstance } = await import("./LinkInstance.js");
        return new LinkInstance(this.#pluginManager, container);
    }
    loadOptions() {
    }
    needsPlugin() {
        return true;
    }
}
exports.LinksPlugin = LinksPlugin;
