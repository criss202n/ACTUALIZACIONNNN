export type BodyStage = 'inicio' | 'relleno' | 'intermedio' | 'glow_up';
export type FinaleSceneId = 'mirror_01' | 'near_kiss_13' | 'kiss_14' | 'selfie_17';

export interface FinaleAppearanceInput {
  stage: BodyStage;
  outfit: string;
  hair: string;
  beard: string;
  glasses: boolean;
  hasWatch: boolean;
  skinState?: string;
  eligibleForKiss: boolean;
  expression?: string;
}

export interface GeneratePanelRequest {
  sceneId: FinaleSceneId;
  appearance: FinaleAppearanceInput;
  forceRegenerate?: boolean;
  referenceImageDataUrl?: string;
}

export const FINALE_PROMPT_VERSION = 'v1';
export const FINALE_IMAGE_MODEL = 'gemini-3.1-flash-lite-image';

const VALID_STAGES = new Set<BodyStage>(['inicio', 'relleno', 'intermedio', 'glow_up']);
const VALID_SCENES = new Set<FinaleSceneId>(['mirror_01', 'near_kiss_13', 'kiss_14', 'selfie_17']);

export function isGlowUpBodyStage(stage: string): boolean {
  return stage === 'intermedio' || stage === 'glow_up';
}

export function normalizeOutfitKey(outfit?: string): string {
  const raw = String(outfit || 'casual_shirt').toLowerCase().trim();
  if (raw === 'stained_tee' || raw === 'stained') return 'stained_tee';
  if (raw === 'clean_tee' || raw === 'clean') return 'clean_tee';
  if (raw === 'casual_shirt' || raw === 'casual') return 'casual_shirt';
  if (raw === 'smart_jacket' || raw === 'jacket') return 'smart_jacket';
  if (raw === 'reunion_outfit' || raw === 'gala_suit' || raw === 'gala') return 'reunion_outfit';
  return 'casual_shirt';
}

export function normalizeHairKey(hair?: string): string {
  const raw = String(hair || 'quiff').toLowerCase().trim();
  const map: Record<string, string> = {
    hippie_long: 'long',
    messy_greasy: 'long',
    styled: 'quiff',
    quiff: 'quiff',
    fade: 'fade',
    textured_crop: 'textured_crop',
    side_part: 'side_part',
    curtains: 'curtains',
    buzz: 'buzz',
    slick_back: 'slick_back',
    combed: 'combed',
    long: 'long'
  };
  return map[raw] || 'quiff';
}

export function normalizeBeardKey(beard?: string): string {
  const raw = String(beard || 'clean').toLowerCase().trim();
  const allowed = new Set(['clean', 'scruffy', 'trimmed', 'full', 'goatee', 'mustache']);
  return allowed.has(raw) ? raw : 'clean';
}

export function validateGeneratePanelRequest(raw: unknown): {
  ok: true;
  data: GeneratePanelRequest;
} | {
  ok: false;
  status: number;
  error: string;
} {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, status: 400, error: 'Solicitud inválida.' };
  }
  const body = raw as Record<string, unknown>;
  const sceneId = String(body.sceneId || '') as FinaleSceneId;
  if (!VALID_SCENES.has(sceneId)) {
    return { ok: false, status: 400, error: 'Viñeta no válida para personalización.' };
  }

  const appRaw = (body.appearance && typeof body.appearance === 'object')
    ? (body.appearance as Record<string, unknown>)
    : null;
  if (!appRaw) {
    return { ok: false, status: 400, error: 'Faltan los datos de apariencia de Fede.' };
  }

  const rawStage = String(appRaw.stage || 'inicio') as BodyStage;
  const stage: BodyStage = VALID_STAGES.has(rawStage) ? rawStage : 'inicio';
  const eligibleForKiss = Boolean(appRaw.eligibleForKiss) && isGlowUpBodyStage(stage);

  // Defense-in-depth: never allow generating romantic kiss scenes without Glow Up physique
  if ((sceneId === 'near_kiss_13' || sceneId === 'kiss_14') && !eligibleForKiss) {
    return {
      ok: false,
      status: 400,
      error: 'La escena de beso con Cami requiere físico de glow up.'
    };
  }

  let referenceImageDataUrl: string | undefined;
  if (typeof body.referenceImageDataUrl === 'string' && body.referenceImageDataUrl.length > 0) {
    if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(body.referenceImageDataUrl)) {
      return { ok: false, status: 400, error: 'Formato de imagen de referencia inválido.' };
    }
    if (body.referenceImageDataUrl.length > 3_500_000) {
      return { ok: false, status: 400, error: 'La imagen de referencia es demasiado grande.' };
    }
    referenceImageDataUrl = body.referenceImageDataUrl;
  }

  return {
    ok: true,
    data: {
      sceneId,
      forceRegenerate: Boolean(body.forceRegenerate),
      referenceImageDataUrl,
      appearance: {
        stage,
        outfit: normalizeOutfitKey(String(appRaw.outfit || 'casual_shirt')),
        hair: normalizeHairKey(String(appRaw.hair || 'quiff')),
        beard: normalizeBeardKey(String(appRaw.beard || 'clean')),
        glasses: Boolean(appRaw.glasses),
        hasWatch: Boolean(appRaw.hasWatch),
        skinState: String(appRaw.skinState || 'clean'),
        eligibleForKiss,
        expression: String(appRaw.expression || 'happy')
      }
    }
  };
}

export function buildAppearanceFingerprint(
  sceneId: FinaleSceneId,
  appearance: FinaleAppearanceInput
): string {
  const stage = VALID_STAGES.has(appearance.stage) ? appearance.stage : 'inicio';
  const outfit = normalizeOutfitKey(appearance.outfit);
  const hair = normalizeHairKey(appearance.hair);
  const beard = normalizeBeardKey(appearance.beard);
  const glasses = appearance.glasses ? 'g1' : 'g0';
  const watch = appearance.hasWatch ? 'w1' : 'w0';
  const rom = (appearance.eligibleForKiss && isGlowUpBodyStage(stage)) ? 'kiss' : 'nokiss';
  return `${FINALE_PROMPT_VERSION}:${sceneId}:${stage}:${outfit}:${hair}:${beard}:${glasses}:${watch}:${rom}`;
}

export function resolveBaseCanvasPath(sceneId: FinaleSceneId, stage: BodyStage): string {
  if (sceneId === 'selfie_17') {
    // Clean canonical 4-friends selfie base (Gonza, Lucas, Marcos, Cami) with fixed Cami arms
    return 'src/assets/images/plate_17_selfie_4friends_canon_1798237074317.jpg';
  }
  if (sceneId === 'mirror_01') {
    return isGlowUpBodyStage(stage)
      ? 'public/assets/images/finale_comic_layers/01_espejo/base.webp'
      : 'src/assets/images/plate_01_espejo_heavy_1798234097067.jpg';
  }
  if (sceneId === 'near_kiss_13') {
    return 'public/assets/images/finale_comic_layers/13_un_centimetro/base.webp';
  }
  return 'public/assets/images/kiss_layers/base.webp';
}

function describeBody(stage: BodyStage): string {
  switch (stage) {
    case 'inicio':
      return 'clearly overweight/heavy body build with a rounded prominent belly, fuller thicker chest, soft broad waist, thicker neck, and noticeably rounder fuller cheeks and soft jawline. MUST look authentically heavy (do NOT slim him down at all)';
    case 'relleno':
      return 'stocky slightly chubby transitional body build ("relleno"), soft slight belly and wider torso, slightly fuller cheeks and softer jawline — NOT skinny and NOT ripped athletic yet';
    case 'intermedio':
      return 'fit healthy average-to-lean build, flat stomach, neat shoulders, defined jawline, natural relaxed posture';
    case 'glow_up':
      return 'athletic toned glow-up physique, broad confident shoulders, trim waist, defined arms fitting snugly in his top, sharp clean jawline, healthy radiant complexion';
  }
}

function describeOutfit(outfit: string): string {
  switch (outfit) {
    case 'stained_tee':
      return 'a worn muted gray-olive crew-neck t-shirt with faint small worn stains on the front, dark casual jeans';
    case 'clean_tee':
      return 'a crisp light sky-blue crew-neck short-sleeve t-shirt (NO jacket, NO blazer, NO overshirt, NO collar shirt — strictly just the plain light sky-blue t-shirt!) and dark navy jeans';
    case 'casual_shirt':
      return 'a neat slate-blue long-sleeve button-down casual shirt (no jacket) and dark jeans';
    case 'smart_jacket':
      return 'a sharp dark navy/charcoal casual blazer jacket layered over a crisp plain white crew-neck t-shirt, dark fitted jeans';
    case 'reunion_outfit':
      return 'a sharp tailored dark navy gala blazer jacket over a crisp light dress shirt or clean white tee, dark fitted trousers';
    default:
      return 'a neat casual slate-blue button-down shirt and dark jeans';
  }
}

function describeHair(hair: string): string {
  switch (hair) {
    case 'fade':
      return 'short modern dark brown hair with clean skin-fade shaved sides and neatly styled short textured top brushed slightly upward/side';
    case 'quiff':
      return 'dark brown hair with neat short sides and voluminous upward-swept quiff on top';
    case 'textured_crop':
      return 'short dark brown textured crop haircut with neat fringe and faded sides';
    case 'side_part':
      return 'neat classic dark brown side-part haircut combed smoothly to one side';
    case 'curtains':
      return 'medium-short dark brown center-parted curtains hairstyle framing the forehead';
    case 'buzz':
      return 'very short clean dark brown buzz cut all over';
    case 'slick_back':
      return 'dark brown hair neatly slicked back cleanly off the forehead';
    case 'combed':
      return 'neat combed short dark brown hair laid smoothly flat with tidy sides';
    case 'long':
      return 'shaggy messy shoulder-skimming medium-long dark brown hair with loose strands';
    default:
      return 'short neat dark brown hair';
  }
}

function describeBeard(beard: string): string {
  switch (beard) {
    case 'clean':
      return 'COMPLETELY CLEAN-SHAVEN face with smooth bare cheeks, chin, and upper lip — ZERO stubble, ZERO beard, ZERO shadow';
    case 'scruffy':
      return 'light scruffy unshaven stubble beard across the jaw and chin';
    case 'trimmed':
      return 'neatly groomed short boxed trimmed beard and mustache';
    case 'full':
      return 'thick full dark brown beard covering cheeks, jaw, and chin with mustache';
    case 'goatee':
      return 'neat goatee beard on the chin and mustache with smooth shaved cheeks';
    case 'mustache':
      return 'clean dark brown mustache on upper lip with smooth shaved cheeks and jaw';
    default:
      return 'COMPLETELY CLEAN-SHAVEN face with zero stubble';
  }
}

function describeAccessories(appearance: FinaleAppearanceInput): string {
  const glassesRule = appearance.glasses
    ? 'WEARS classic rectangular dark-rimmed eyeglasses on his face'
    : 'NO eyeglasses and NO sunglasses (bare eyes clearly visible)';
  const watchRule = appearance.hasWatch
    ? 'WEARS a sleek dark wristwatch on his left wrist'
    : 'NO wristwatch';
  return `${glassesRule}; ${watchRule}`;
}

export function buildScenePrompt(req: GeneratePanelRequest): string {
  const { sceneId, appearance, referenceImageDataUrl } = req;
  const bodyDesc = describeBody(appearance.stage);
  const outfitDesc = describeOutfit(appearance.outfit);
  const hairDesc = describeHair(appearance.hair);
  const beardDesc = describeBeard(appearance.beard);
  const accDesc = describeAccessories(appearance);

  const refNote = referenceImageDataUrl
    ? 'IMAGE 2 is the exact customized character sprite of Fede from the game. Match IMAGE 2 closely for Fede’s exact hair shape, beard/clean-shaven face, eyeglasses/no-eyeglasses, shirt color and type, wristwatch, and body build proportions — rendered naturally in the rich graphic-novel comic art style and lighting of IMAGE 1 (NOT pasted flat!).'
    : 'Match every single physical detail of Fede below with 100% precision.';

  const fedeChecklist = [
    `FEDES EXACT CUSTOM APPEARANCE (DO NOT INVENT OR CHANGE ANY OF THESE):`,
    `- Body build: ${bodyDesc}.`,
    `- Clothing: ${outfitDesc}.`,
    `- Hairstyle: ${hairDesc}.`,
    `- Facial hair: ${beardDesc}.`,
    `- Accessories: ${accDesc}.`,
    `- ${refNote}`
  ].join('\n');

  const styleFooter =
    'ART STYLE & OUTPUT RULES: Vertical 9:16 warm graphic-novel comic illustration with crisp dark ink outlines, expressive cel-shading, consistent warm lighting, and natural anatomy. Zero text, zero speech bubbles, zero watermarks, zero borders, zero pasted-sprite look.';

  if (sceneId === 'selfie_17') {
    return [
      'Edit IMAGE 1 (the night backyard patio selfie of four friends in Buenos Aires).',
      'KEEP the four existing friends (Gonza in light blue zip hoodie on far left, Lucas in green track jacket upper right, Marcos in mustard overshirt with black headphones lower right, and Cami in mauve ribbed knit sweater lower center taking the selfie) COMPLETELY IDENTICAL in faces, poses, clothes, and expressions, plus keep the red brick wall, glowing parrilla fire, and festoon string lights unchanged.',
      'ADD Fede naturally standing in the open warm patio space on the left-center directly between Gonza (who can gently rest a hand near his shoulder) and Cami/Lucas, smiling warmly toward the selfie camera as part of the real group photo.',
      'Fede MUST look seamlessly drawn into the scene at matching scale, perspective, warm orange/gold rim light from the grill and string lights, and comic ink line weight.',
      fedeChecklist,
      styleFooter
    ].join('\n\n');
  }

  if (sceneId === 'mirror_01') {
    return [
      'Edit IMAGE 1 (bedroom mirror scene at night with warm bedside lamp, wooden mirror frame, framed wall photos, curtains, and bed).',
      'KEEP the cozy bedroom background, warm lamp lighting, wooden mirror frame, and camera framing identical.',
      'Update BOTH Fede in the room AND his exact matching reflection inside the mirror on the left so they portray the exact same customized Fede adjusting his sleeve/shirt/collar with a natural subtle confident smile (or thoughtful determined smile if heavy).',
      'Ensure the reflection in the mirror accurately mirrors his real body build, shirt, haircut, facial hair, glasses, and wristwatch.',
      fedeChecklist,
      styleFooter
    ].join('\n\n');
  }

  if (sceneId === 'near_kiss_13') {
    return [
      'Edit IMAGE 1 (romantic Buenos Aires rooftop terrace at night under wooden pergola, warm string lights, crescent moon, and glowing Obelisco skyline).',
      'KEEP Cami (right side, wavy brown hair, mauve ribbed knit sweater, hand resting warmly on Fede’s chest, blushing shy smile) and the entire night terrace background, moon, string lights, and skyline COMPLETELY IDENTICAL.',
      'Update ONLY Fede (left side, seen in side profile facing Cami, about one centimeter from kissing her) so he exactly matches the player’s customized Fede while keeping the tender romantic framing.',
      fedeChecklist,
      styleFooter
    ].join('\n\n');
  }

  // kiss_14
  return [
    'Edit IMAGE 1 (romantic kiss on a Buenos Aires rooftop terrace at night under wooden pergola, warm string lights, crescent moon, and glowing Obelisco skyline).',
    'KEEP Cami (right side, wavy brown hair, mauve ribbed knit sweater, hand gently on Fede’s chest, eyes closed, blushing soft kiss) and the entire night terrace background, moon, string lights, and skyline COMPLETELY IDENTICAL.',
    'Update ONLY Fede (left side, seen in side profile with eyes gently closed kissing Cami) so he exactly matches the player’s customized Fede with zero mismatched blazer/hair/beard.',
    fedeChecklist,
    styleFooter
  ].join('\n\n');
}
