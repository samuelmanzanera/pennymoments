import ExpoModulesCore

// ---------------------------------------------------------------------------
// PennyOcr — on-device receipt text recognition (no network, no server).
// Runs Apple's Vision framework on the photo and returns each recognized
// text line with its vertical position (0 = bottom of the image, 1 = top),
// so JavaScript can reconstruct the receipt top-to-bottom.
// ---------------------------------------------------------------------------

enum PennyOcrError: Error, LocalizedError {
  case invalidUri
  case unreadableImage

  var errorDescription: String? {
    switch self {
    case .invalidUri: return "Fichier image introuvable."
    case .unreadableImage: return "Impossible de lire cette photo."
    }
  }
}

public class PennyOcrModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PennyOcr")

    AsyncFunction("recognizeText") { (uri: String) -> [[String: Any]] in
      let cleaned = uri.replacingOccurrences(of: "file://", with: "")
      guard let image = UIImage(contentsOfFile: cleaned), let cgImage = image.cgImage else {
        throw PennyOcrError.unreadableImage
      }

      let request = VNRecognizeTextRequest()
      request.recognitionLevel = .accurate
      request.usesLanguageCorrection = false
      request.automaticallyDetectsLanguage = true

      let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
      try handler.perform([request])

      let observations = request.results ?? []
      return observations.compactMap { observation -> [String: Any]? in
        guard let candidate = observation.topCandidates(1).first else { return nil }
        return [
          "text": candidate.string,
          "confidence": Double(candidate.confidence),
          // Vision's boundingBox origin is bottom-left → 0 = bottom.
          "y": Double(observation.boundingBox.origin.y),
        ]
      }
    }
  }
}
