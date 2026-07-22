// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson — https://benrichardson.dev
// Additional terms under AGPL-3.0 section 7(b) apply; see ADDITIONAL-TERMS.md.
/**
 * Streaming hash worker. Reads a File via its ReadableStream so memory stays
 * flat regardless of file size, fans each chunk into every requested algorithm,
 * and streams back progress + throughput. Supports cooperative abort.
 */
/// <reference lib="webworker" />
import { createMultiHasher } from './hasher';
import type { HashRequest, WorkerRequest, WorkerResponse } from './types';

declare const self: DedicatedWorkerGlobalScope;

const aborted = new Set<number>();

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;
  if (msg.type === 'abort') {
    aborted.add(msg.jobId);
    return;
  }
  if (msg.type === 'hash') void run(msg);
};

function post(m: WorkerResponse): void {
  self.postMessage(m);
}

async function run(req: HashRequest): Promise<void> {
  const { jobId, file, algos } = req;
  try {
    const multi = await createMultiHasher(algos);
    const total = file.size;
    let processed = 0;
    const start = performance.now();
    let lastPost = 0;

    const emitProgress = (now: number) => {
      const secs = (now - start) / 1000;
      post({
        type: 'progress',
        jobId,
        processed,
        total,
        bytesPerSec: secs > 0 ? processed / secs : 0,
      });
      lastPost = now;
    };

    if (typeof file.stream === 'function') {
      const reader = file.stream().getReader();
      for (;;) {
        if (aborted.has(jobId)) {
          aborted.delete(jobId);
          void reader.cancel().catch(() => {});
          return;
        }
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = value instanceof Uint8Array ? value : new Uint8Array(value as ArrayBufferLike);
        multi.update(chunk);
        processed += chunk.byteLength;
        const now = performance.now();
        if (now - lastPost >= 80 || processed === total) emitProgress(now);
      }
    } else {
      // Fallback: whole-file read (older engines without File.stream()).
      const buf = new Uint8Array(await file.arrayBuffer());
      multi.update(buf);
      processed = buf.byteLength;
      emitProgress(performance.now());
    }

    if (aborted.has(jobId)) {
      aborted.delete(jobId);
      return;
    }
    post({ type: 'done', jobId, hashes: multi.finalize(), elapsedMs: performance.now() - start });
  } catch (err) {
    post({ type: 'error', jobId, message: err instanceof Error ? err.message : String(err) });
  }
}
