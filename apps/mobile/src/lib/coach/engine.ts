// ---------------------------------------------------------------------------
// Coach enhancement facade.
//
// Metro resolves `./engine` to `engine.native.ts` on iOS/Android and to
// `engine.web.ts` on web — same pattern as the voice engine. Consumers import
// `CoachEnhanceContext` from ./prompt directly.
// ---------------------------------------------------------------------------

export { coachEngine } from "./engine.web";
