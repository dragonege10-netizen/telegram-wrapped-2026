import { parseTelegramFileInput, type ParseProgress } from '../parser/telegramParser';
import { analyzeChat } from '../analytics/metricsEngine';
import type { AnalysisConfig, ParsedChatResult } from '../types/wrapped';

type WorkerRequest =
  | {
      id: number;
      type: 'parse';
      files: File[];
      timezone: string;
    }
  | {
      id: number;
      type: 'analyze';
      parsed: ParsedChatResult;
      config: AnalysisConfig;
    };

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  try {
    if (req.type === 'parse') {
      const parsed = await parseTelegramFileInput(
        req.files,
        req.timezone,
        (progress: ParseProgress) => {
          self.postMessage({ id: req.id, type: 'progress', progress });
        }
      );
      // Functions are not structured-cloneable; main thread reattaches local media resolver
      const { resolveMediaBlob: _ignored, ...serializable } = parsed;
      self.postMessage({ id: req.id, type: 'done', result: serializable });
      return;
    }

    if (req.type === 'analyze') {
      self.postMessage({
        id: req.id,
        type: 'progress',
        progress: {
          stage: 'normalizing',
          percent: 65,
          detail: 'Считаем статистику и ищем смешные моменты...',
        },
      });
      const result = analyzeChat(req.parsed, req.config);
      self.postMessage({ id: req.id, type: 'done', result });
    }
  } catch (err) {
    self.postMessage({
      id: req.id,
      type: 'error',
      message: err instanceof Error ? err.message : 'Ошибка обработки в фоновом потоке.',
    });
  }
};
