// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Ben Richardson — https://benrichardson.dev
// Additional terms under AGPL-3.0 section 7(b) apply; see ADDITIONAL-TERMS.md.
/** Shared types across the app, the worker, and the tests. */

export type AlgoId =
  | 'crc32'
  | 'md5'
  | 'sha1'
  | 'sha256'
  | 'sha512'
  | 'sha3-256'
  | 'blake2b-256'
  | 'blake3'
  | 'xxh64';

export type Tab = 'files' | 'text' | 'hmac';
export type TextInputMode = 'utf8' | 'hex' | 'base64';

/** Descriptor for one hash algorithm. */
export interface AlgoInfo {
  id: AlgoId;
  label: string;
  /** Length of the lowercase hex digest. Used to auto-detect a pasted checksum. */
  hexLength: number;
  /** True for cryptographically strong digests suitable for security decisions. */
  strong: boolean;
  /** One-line description surfaced in the UI. */
  note: string;
}

/** A finished digest set for one input, keyed by algorithm id. */
export type HashSet = Partial<Record<AlgoId, string>>;

/* ----- worker RPC contract ----- */

export interface HashRequest {
  type: 'hash';
  /** Correlation id so responses can be matched to a file. */
  jobId: number;
  file: File;
  algos: AlgoId[];
}

export interface AbortRequest {
  type: 'abort';
  jobId: number;
}

export type WorkerRequest = HashRequest | AbortRequest;

export interface ProgressMessage {
  type: 'progress';
  jobId: number;
  processed: number;
  total: number;
  /** Bytes per second over the run so far. */
  bytesPerSec: number;
}

export interface DoneMessage {
  type: 'done';
  jobId: number;
  hashes: HashSet;
  /** Total wall-clock milliseconds spent hashing. */
  elapsedMs: number;
}

export interface ErrorMessage {
  type: 'error';
  jobId: number;
  message: string;
}

export type WorkerResponse = ProgressMessage | DoneMessage | ErrorMessage;

/** Result of matching a pasted expected checksum against computed hashes. */
export interface VerifyResult {
  status: 'match' | 'mismatch' | 'pending' | 'idle' | 'unknown-length';
  /** The algorithm whose digest equalled the expected value (on a match). */
  matchedAlgo?: AlgoId;
  /** Algorithms whose digest length matches the expected value's length. */
  candidates: AlgoId[];
  /** Normalised expected value (lowercase hex, no filename/prefix/whitespace). */
  normalized: string;
}
