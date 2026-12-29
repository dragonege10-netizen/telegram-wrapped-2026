import type {
  AnalysisConfig,
  ChatAnalyticsResult,
  ParsedChatResult,
} from '../types/wrapped';
import {
  createLocalMediaResolver,
  parseTelegramFileInput,
  type ParseProgress,
} from '../parser/telegramParser';
import { analyzeChat } from '../analytics/metricsEngine';
import ChatAnalysisWorker from './chatAnalysis.worker?worker&inline';

let nextRequestId = 1;

function createCancelledError() {
  return new Error('Обработка отменена пользователем.');
}

export function runParseInWorker(
  files: FileList | File[],
  timezone: string,
  onProgress?: (p: ParseProgress) => void,
  signal?: AbortSignal
): Promise<ParsedChatResult> {
  const fileArr = Array.from(files);

  if (typeof Worker === 'undefined') {
    return parseTelegramFileInput(fileArr, timezone, onProgress);
  }

  return new Promise<ParsedChatResult>((resolve, reject) => {
    if (signal?.aborted) {
      reject(createCancelledError());
      return;
    }

    let worker: Worker;
    try {
      worker = new ChatAnalysisWorker();
    } catch {
      void parseTelegramFileInput(fileArr, timezone, onProgress).then(resolve, reject);
      return;
    }

    const reqId = nextRequestId++;
    let settled = false;

    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort);
      worker.terminate();
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(createCancelledError());
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    worker.onmessage = (e: MessageEvent) => {
      if (settled) return;
      const msg = e.data as {
        id: number;
        type: 'progress' | 'done' | 'error';
        progress?: ParseProgress;
        result?: ParsedChatResult;
        message?: string;
      };
      if (!msg || msg.id !== reqId) return;

      if (msg.type === 'progress' && msg.progress) {
        onProgress?.(msg.progress);
      } else if (msg.type === 'done' && msg.result) {
        settled = true;
        cleanup();
        const serializable = msg.result;
        resolve({
          ...serializable,
          resolveMediaBlob: serializable.hasMediaFiles
            ? createLocalMediaResolver(fileArr)
            : undefined,
        });
      } else if (msg.type === 'error') {
        settled = true;
        cleanup();
        reject(new Error(msg.message || 'Не удалось обработать архив.'));
      }
    };

    worker.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      // Fallback to main thread if worker script fails in restricted environment
      void parseTelegramFileInput(fileArr, timezone, onProgress).then(resolve, reject);
    };

    worker.postMessage({
      id: reqId,
      type: 'parse',
      files: fileArr,
      timezone,
    });
  });
}

export function runAnalyzeInWorker(
  parsedChat: ParsedChatResult,
  config: AnalysisConfig,
  signal?: AbortSignal
): Promise<ChatAnalyticsResult> {
  if (typeof Worker === 'undefined') {
    return Promise.resolve(analyzeChat(parsedChat, config));
  }

  return new Promise<ChatAnalyticsResult>((resolve, reject) => {
    if (signal?.aborted) {
      reject(createCancelledError());
      return;
    }

    let worker: Worker;
    try {
      worker = new ChatAnalysisWorker();
    } catch {
      resolve(analyzeChat(parsedChat, config));
      return;
    }

    const reqId = nextRequestId++;
    let settled = false;

    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort);
      worker.terminate();
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(createCancelledError());
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    worker.onmessage = (e: MessageEvent) => {
      if (settled) return;
      const msg = e.data as {
        id: number;
        type: 'progress' | 'done' | 'error';
        result?: ChatAnalyticsResult;
        message?: string;
      };
      if (!msg || msg.id !== reqId) return;

      if (msg.type === 'done' && msg.result) {
        settled = true;
        cleanup();
        resolve(msg.result);
      } else if (msg.type === 'error') {
        settled = true;
        cleanup();
        reject(new Error(msg.message || 'Ошибка анализа переписки.'));
      }
    };

    worker.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(analyzeChat(parsedChat, config));
    };

    // Strip non-cloneable function property before posting
    const { resolveMediaBlob: _ignored, ...serializable } = parsedChat;
    worker.postMessage({
      id: reqId,
      type: 'analyze',
      parsed: serializable,
      config,
    });
  });
}
