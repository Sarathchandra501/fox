"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadEmojiShape = loadEmojiShape;
const Utils_js_1 = require("./Utils.js");
async function loadEmojiShape(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(async (e) => {
        const { EmojiDrawer } = await import("./EmojiDrawer.js");
        e.pluginManager.addShape(Utils_js_1.validTypes, () => Promise.resolve(new EmojiDrawer()));
    });
}
