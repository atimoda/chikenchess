import { z } from "zod";
import { instrumentSchema, effectsSchema } from "../music/creative";

const effectSchema = effectsSchema.extend({
  lpf: z.number().finite().min(20).max(20000).optional(),
  hpf: z.number().finite().min(0).max(20000).optional(),
});
const paramsSchema = z
  .object({
    pieceId: z.string().regex(/^(w:[a-h][12]|b:[a-h][78])$/),
    instrument: instrumentSchema,
    effects: effectSchema.optional(),
  })
  .strict();

/** `contextSections`: section ids of the match's shared arrangement (its context city's kit). */
export function parsePieceParams(value: unknown, contextSections?: readonly string[]) {
  if (JSON.stringify(value).length > 120000)
    throw new Error("Piece parameters are too large");
  const params = paramsSchema.parse(value);
  const instrument = params.instrument;
  if (Object.values(instrument.arrangement.sections).some(section => (section.variation ?? 0) >= instrument.pianoRolls.length)
    || (instrument.selectedVariation ?? 0) >= instrument.pianoRolls.length)
    throw new Error("Unknown MIDI variation");
  if (contextSections) {
    const assignments = instrument.arrangement.sections;
    if (Object.keys(assignments).length !== contextSections.length || contextSections.some(id => !Object.hasOwn(assignments, id)))
      throw new Error("Piece arrangement does not match the shared context");
  }
  return params;
}
