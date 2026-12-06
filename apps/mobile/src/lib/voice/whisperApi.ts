// Runtime accessor for `whisper.rn`, typed from the package's real
// declarations (`lib/typescript/index.d.ts`, see whisper-rn.ts for why the
// import specifier cannot be used directly with TypeScript).
import type {
  ContextOptions,
  TranscribeFileOptions,
  TranscribeResult,
  WhisperContext,
} from "../../../node_modules/whisper.rn/lib/typescript/index";

export type { ContextOptions, TranscribeFileOptions, TranscribeResult, WhisperContext };

type WhisperModule = {
  initWhisper(options: ContextOptions): Promise<WhisperContext>;
};

export function requireWhisper(): WhisperModule {
  // Metro resolves the subpath through the package "exports" map
  // (react-native condition → src/index.ts).
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("whisper.rn/index") as WhisperModule;
}
