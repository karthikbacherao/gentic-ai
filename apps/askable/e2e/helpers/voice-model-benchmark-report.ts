import fs from 'node:fs/promises';
import path from 'node:path';
import {
  finalizeBenchmarkReport,
  modelIdToSlug,
  type VoiceModelBenchmarkReport,
} from './voice-model-benchmark';

export async function writeBenchmarkReport(
  report: VoiceModelBenchmarkReport,
  outputDir?: string,
): Promise<string> {
  const finalized = finalizeBenchmarkReport(report);
  const dir =
    outputDir ?? path.resolve(process.cwd(), 'test-results', 'model-benchmark');
  await fs.mkdir(dir, { recursive: true });
  const slug = modelIdToSlug(finalized.runnerExpectedModelId);
  const fileName = `${finalized.channel}-model-${slug}-${Date.now()}.json`;
  const filePath = path.join(dir, fileName);
  await fs.writeFile(filePath, `${JSON.stringify(finalized, null, 2)}\n`, 'utf8');
  return filePath;
}
