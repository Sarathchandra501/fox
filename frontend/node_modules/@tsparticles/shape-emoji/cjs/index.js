"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadEmojiShape = loadEmojiShape;
const EmojiDrawer_js_1 = require("./EmojiDrawer.js");
const Utils_js_1 = require("./Utils.js");
async function loadEmojiShape(engine) {
    engine.checkVersion("4.6.0");
    await engine.pluginManager.register(e => {
        e.pluginManager.addShape(Utils_js_1.validTypes, () => Promise.resolve(new EmojiDrawer_js_1.EmojiDrawer()));
    });
}
