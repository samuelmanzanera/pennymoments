// ---------------------------------------------------------------------------
// OCR bridge — thin layer over the local PennyOcr native module (iOS, Vision
// framework). Everything runs on-device; nothing is uploaded.
// ---------------------------------------------------------------------------

import { Platform } from "react-native";
import { requireNativeModule } from "expo-modules-core";

export interface OcrLine {
  text: string;
  confidence: number;
  /** 0 = bottom of the image, 1 = top (Vision boundingBox origin). */
  y: number;
}

interface PennyOcrModuleType {
  recognizeText(uri: string): Promise<OcrLine[]>;
}

let cachedModule: PennyOcrModuleType | null = null;

/** OCR is native-only for now (iOS Vision). Android comes later. */
export function isOcrAvailable(): boolean {
  return Platform.OS === "ios";
}

function getModule(): PennyOcrModuleType {
  if (!cachedModule) {
    const mod = requireNativeModule<PennyOcrModuleType>("PennyOcr");
    cachedModule = mod;
    return mod;
  }
  return cachedModule;
}

export async function recognizeReceiptLines(imageUri: string): Promise<OcrLine[]> {
  if (!isOcrAvailable()) {
    throw new Error("Le scanner de ticket est disponible sur iPhone (et bientôt Android).");
  }
  return getModule().recognizeText(imageUri);
}
