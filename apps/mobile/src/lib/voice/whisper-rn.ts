// Types for `whisper.rn` 0.7.x.
//
// Expo's base tsconfig sets `customConditions: ["react-native"]`, which makes
// TypeScript resolve whisper.rn to its TS *source* (src/index.ts) instead of
// its prebuilt declarations — and that source does not typecheck standalone
// (`global` references, legacy asset types). The value import therefore uses
// `require` (see engine.native.ts), typed from the package's real
// `lib/typescript/index.d.ts` via a relative import, which bypasses the
// "exports" map entirely.

import type {
  ContextOptions,
  TranscribeFileOptions,
  TranscribeResult,
  WhisperContext,
} from "../../../node_modules/whisper.rn/lib/typescript/index";

export type { ContextOptions, TranscribeFileOptions, TranscribeResult, WhisperContext };
