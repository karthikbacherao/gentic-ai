"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.writeBenchmarkReport = writeBenchmarkReport;
const promises_1 = __importDefault(require("node:fs/promises"));
const node_path_1 = __importDefault(require("node:path"));
const voice_model_benchmark_1 = require("./voice-model-benchmark");
async function writeBenchmarkReport(report, outputDir) {
    const finalized = (0, voice_model_benchmark_1.finalizeBenchmarkReport)(report);
    const dir = outputDir ?? node_path_1.default.resolve(process.cwd(), 'test-results', 'model-benchmark');
    await promises_1.default.mkdir(dir, { recursive: true });
    const slug = (0, voice_model_benchmark_1.modelIdToSlug)(finalized.runnerExpectedModelId);
    const fileName = `${finalized.channel}-model-${slug}-${Date.now()}.json`;
    const filePath = node_path_1.default.join(dir, fileName);
    await promises_1.default.writeFile(filePath, `${JSON.stringify(finalized, null, 2)}\n`, 'utf8');
    return filePath;
}
