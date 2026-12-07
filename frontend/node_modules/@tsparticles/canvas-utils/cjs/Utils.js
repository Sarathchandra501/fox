"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.drawLine = drawLine;
exports.getCanvasImageData = getCanvasImageData;
exports.getImageData = getImageData;
exports.getTextData = getTextData;
exports.loadFont = loadFont;
const engine_1 = require("@tsparticles/engine");
const defaultWidth = 0, indexesOffset = {
    r: 0,
    g: 1,
    b: 2,
    a: 3,
}, alphaMax = 255, alphaFactor = engine_1.identity / alphaMax;
function drawLine(context, begin, end) {
    context.beginPath();
    context.moveTo(begin.x, begin.y);
    context.lineTo(end.x, end.y);
    context.closePath();
}
function getCanvasImageData(ctx, size, offset, clear = true) {
    const imageData = ctx.getImageData(engine_1.originPoint.x, engine_1.originPoint.y, size.width, size.height).data;
    if (clear) {
        ctx.clearRect(engine_1.originPoint.x, engine_1.originPoint.y, size.width, size.height);
    }
    const pixels = [];
    for (let i = 0; i < imageData.length; i += offset) {
        const idx = i / offset, pos = {
            x: idx % size.width,
            y: Math.floor(idx / size.width),
        };
        pixels[pos.y] ??= [];
        const row = pixels[pos.y];
        if (!row) {
            continue;
        }
        row[pos.x] = {
            r: imageData[i + indexesOffset.r] ?? engine_1.defaultRgbMin,
            g: imageData[i + indexesOffset.g] ?? engine_1.defaultRgbMin,
            b: imageData[i + indexesOffset.b] ?? engine_1.defaultRgbMin,
            a: (imageData[i + indexesOffset.a] ?? engine_1.defaultAlpha) * alphaFactor,
        };
    }
    return {
        pixels,
        width: Math.min(...pixels.map(row => row.length)),
        height: pixels.length,
    };
}
function getImageData(src, offset, canvasSettings) {
    const image = new Image();
    image.crossOrigin = "Anonymous";
    const p = new Promise((resolve, reject) => {
        image.onerror = reject;
        image.onload = () => {
            const canvas = (0, engine_1.safeDocument)().createElement("canvas");
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext("2d", canvasSettings);
            if (!context) {
                reject(new Error("Could not get canvas context"));
                return;
            }
            context.drawImage(image, engine_1.originPoint.x, engine_1.originPoint.y, image.width, image.height, engine_1.originPoint.x, engine_1.originPoint.y, canvas.width, canvas.height);
            resolve(getCanvasImageData(context, canvas, offset));
        };
    });
    image.src = src;
    return p;
}
function getTextData(textOptions, offset, fill, canvasSettings) {
    const canvas = (0, engine_1.safeDocument)().createElement("canvas"), context = canvas.getContext("2d", canvasSettings), { font, text, lines: linesOptions, color } = textOptions;
    if (!text || !context) {
        return;
    }
    const lines = text.split(linesOptions.separator), fontSize = (0, engine_1.isNumber)(font.size) ? `${font.size.toString()}px` : font.size, linesData = [];
    let maxWidth = 0, totalHeight = 0;
    for (const line of lines) {
        context.font = `${font.style || ""} ${font.variant || ""} ${font.weight || ""} ${fontSize} ${font.family}`;
        const measure = context.measureText(line), lineData = {
            measure,
            text: line,
            height: measure.actualBoundingBoxAscent + measure.actualBoundingBoxDescent,
            width: measure.width,
        };
        maxWidth = Math.max(maxWidth || defaultWidth, lineData.width);
        totalHeight += lineData.height + linesOptions.spacing;
        linesData.push(lineData);
    }
    canvas.width = maxWidth;
    canvas.height = totalHeight;
    let currentHeight = 0;
    for (const line of linesData) {
        context.font = `${font.style || ""} ${font.variant || ""} ${font.weight || ""} ${fontSize} ${font.family}`;
        if (fill) {
            context.fillStyle = color;
            context.fillText(line.text, engine_1.originPoint.x, currentHeight + line.measure.actualBoundingBoxAscent);
        }
        else {
            context.strokeStyle = color;
            context.strokeText(line.text, engine_1.originPoint.x, currentHeight + line.measure.actualBoundingBoxAscent);
        }
        currentHeight += line.height + linesOptions.spacing;
    }
    return getCanvasImageData(context, canvas, offset);
}
async function loadFont(font, weight) {
    try {
        await (0, engine_1.safeDocument)().fonts.load(`${weight ?? "400"} 36px '${font ?? "Verdana"}'`);
    }
    catch {
    }
}
