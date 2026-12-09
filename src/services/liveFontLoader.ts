import type { FontProject, FontStyleVariant } from '../types/font.ts';
import { compileStyleToOpentypeFont } from '../engine/fontCompiler.ts';

const registeredFaces = new Map<string, FontFace>();

/**
 * Compiles a TypeFoundry project style into a genuine OpenType binary buffer in-browser
 * and registers it via the CSS FontFace API so Typography Preview, Specimen Generator,
 * and Font Pairing Lab render the user's real compiled font!
 */
export async function loadLiveStyleFontFace(
  project: FontProject,
  style: FontStyleVariant
): Promise<string> {
  const familyKey = `TF_${project.id.replace(/[^a-zA-Z0-9]/g, '_')}_${style.id.replace(/[^a-zA-Z0-9]/g, '_')}`;
  try {
    const otFont = compileStyleToOpentypeFont(project, style);
    const buffer = otFont.toArrayBuffer();

    const prev = registeredFaces.get(familyKey);
    if (prev) {
      document.fonts.delete(prev);
      registeredFaces.delete(familyKey);
    }

    const face = new FontFace(familyKey, buffer, {
      weight: String(style.weightClass || 400),
      style: style.italic ? 'italic' : 'normal',
    });
    const loaded = await face.load();
    document.fonts.add(loaded);
    registeredFaces.set(familyKey, loaded);
    return familyKey;
  } catch {
    return familyKey;
  }
}
