/**
 * Roland FP-30X Sight-Reading Flashcards
 * Uses Web MIDI API to read key presses directly from a connected Roland FP-30X
 * (via USB MIDI or OS-paired Bluetooth MIDI) with zero backend or storage.
 */

const NATURAL_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_SEMITONES = [0, 2, 4, 5, 7, 9, 11];

// Letters that correspond to standard black keys when sharpened or flattened
const SHARP_CAPABLE_INDICES = new Set([0, 1, 3, 4, 5]); // C#, D#, F#, G#, A#
const FLAT_CAPABLE_INDICES = new Set([1, 2, 4, 5, 6]);  // Db, Eb, Gb, Ab, Bb

/**
 * Canonical Major, Minor, Dominant 7th, Major 7th, Minor 7th, Diminished, and Augmented chord roots
 * (standard sheet-music spellings with zero double accidentals).
 * Enharmonic keys include common spellings where both avoid double/white-key accidentals.
 */
const CHORD_ROOT_SPECS = [
  // Major triads (1-3-5)
  { letterIndex: 0, accidental: '',  quality: 'major' }, // C Major  (white keys)
  { letterIndex: 1, accidental: '♭', quality: 'major' }, // Db Major
  { letterIndex: 1, accidental: '',  quality: 'major' }, // D Major
  { letterIndex: 2, accidental: '♭', quality: 'major' }, // Eb Major
  { letterIndex: 2, accidental: '',  quality: 'major' }, // E Major
  { letterIndex: 3, accidental: '',  quality: 'major' }, // F Major  (white keys)
  { letterIndex: 3, accidental: '♯', quality: 'major' }, // F# Major
  { letterIndex: 4, accidental: '♭', quality: 'major' }, // Gb Major
  { letterIndex: 4, accidental: '',  quality: 'major' }, // G Major  (white keys)
  { letterIndex: 5, accidental: '♭', quality: 'major' }, // Ab Major
  { letterIndex: 5, accidental: '',  quality: 'major' }, // A Major
  { letterIndex: 6, accidental: '♭', quality: 'major' }, // Bb Major
  { letterIndex: 6, accidental: '',  quality: 'major' }, // B Major

  // Minor triads (1-b3-5)
  { letterIndex: 0, accidental: '',  quality: 'minor' }, // C Minor
  { letterIndex: 0, accidental: '♯', quality: 'minor' }, // C# Minor
  { letterIndex: 1, accidental: '',  quality: 'minor' }, // D Minor  (white keys)
  { letterIndex: 1, accidental: '♯', quality: 'minor' }, // D# Minor
  { letterIndex: 2, accidental: '♭', quality: 'minor' }, // Eb Minor
  { letterIndex: 2, accidental: '',  quality: 'minor' }, // E Minor  (white keys)
  { letterIndex: 3, accidental: '',  quality: 'minor' }, // F Minor
  { letterIndex: 3, accidental: '♯', quality: 'minor' }, // F# Minor
  { letterIndex: 4, accidental: '',  quality: 'minor' }, // G Minor
  { letterIndex: 4, accidental: '♯', quality: 'minor' }, // G# Minor
  { letterIndex: 5, accidental: '',  quality: 'minor' }, // A Minor  (white keys)
  { letterIndex: 6, accidental: '♭', quality: 'minor' }, // Bb Minor
  { letterIndex: 6, accidental: '',  quality: 'minor' }, // B Minor

  // Dominant 7th chords (1-3-5-b7)
  { letterIndex: 0, accidental: '',  quality: 'seventh' }, // C7
  { letterIndex: 1, accidental: '♭', quality: 'seventh' }, // Db7
  { letterIndex: 1, accidental: '',  quality: 'seventh' }, // D7
  { letterIndex: 2, accidental: '♭', quality: 'seventh' }, // Eb7
  { letterIndex: 2, accidental: '',  quality: 'seventh' }, // E7
  { letterIndex: 3, accidental: '',  quality: 'seventh' }, // F7
  { letterIndex: 3, accidental: '♯', quality: 'seventh' }, // F#7
  { letterIndex: 4, accidental: '',  quality: 'seventh' }, // G7  (white keys)
  { letterIndex: 5, accidental: '♭', quality: 'seventh' }, // Ab7
  { letterIndex: 5, accidental: '',  quality: 'seventh' }, // A7
  { letterIndex: 6, accidental: '♭', quality: 'seventh' }, // Bb7
  { letterIndex: 6, accidental: '',  quality: 'seventh' }, // B7

  // Major 7th chords (1-3-5-7)
  { letterIndex: 0, accidental: '',  quality: 'maj7' }, // Cmaj7 (white keys)
  { letterIndex: 1, accidental: '♭', quality: 'maj7' }, // Dbmaj7
  { letterIndex: 1, accidental: '',  quality: 'maj7' }, // Dmaj7
  { letterIndex: 2, accidental: '♭', quality: 'maj7' }, // Ebmaj7
  { letterIndex: 2, accidental: '',  quality: 'maj7' }, // Emaj7
  { letterIndex: 3, accidental: '',  quality: 'maj7' }, // Fmaj7 (white keys)
  { letterIndex: 4, accidental: '♭', quality: 'maj7' }, // Gbmaj7
  { letterIndex: 4, accidental: '',  quality: 'maj7' }, // Gmaj7
  { letterIndex: 5, accidental: '♭', quality: 'maj7' }, // Abmaj7
  { letterIndex: 5, accidental: '',  quality: 'maj7' }, // Amaj7
  { letterIndex: 6, accidental: '♭', quality: 'maj7' }, // Bbmaj7
  { letterIndex: 6, accidental: '',  quality: 'maj7' }, // Bmaj7

  // Minor 7th chords (1-b3-5-b7)
  { letterIndex: 0, accidental: '',  quality: 'min7' }, // Cm7
  { letterIndex: 0, accidental: '♯', quality: 'min7' }, // C#m7
  { letterIndex: 1, accidental: '',  quality: 'min7' }, // Dm7   (white keys)
  { letterIndex: 1, accidental: '♯', quality: 'min7' }, // D#m7
  { letterIndex: 2, accidental: '♭', quality: 'min7' }, // Ebm7
  { letterIndex: 2, accidental: '',  quality: 'min7' }, // Em7   (white keys)
  { letterIndex: 3, accidental: '',  quality: 'min7' }, // Fm7
  { letterIndex: 3, accidental: '♯', quality: 'min7' }, // F#m7
  { letterIndex: 4, accidental: '',  quality: 'min7' }, // Gm7
  { letterIndex: 4, accidental: '♯', quality: 'min7' }, // G#m7
  { letterIndex: 5, accidental: '',  quality: 'min7' }, // Am7   (white keys)
  { letterIndex: 6, accidental: '♭', quality: 'min7' }, // Bbm7
  { letterIndex: 6, accidental: '',  quality: 'min7' }, // Bm7

  // Diminished triads (1-b3-b5)
  { letterIndex: 0, accidental: '',  quality: 'dim' }, // Cdim
  { letterIndex: 0, accidental: '♯', quality: 'dim' }, // C#dim
  { letterIndex: 1, accidental: '',  quality: 'dim' }, // Ddim
  { letterIndex: 1, accidental: '♯', quality: 'dim' }, // D#dim
  { letterIndex: 2, accidental: '',  quality: 'dim' }, // Edim
  { letterIndex: 3, accidental: '',  quality: 'dim' }, // Fdim
  { letterIndex: 3, accidental: '♯', quality: 'dim' }, // F#dim
  { letterIndex: 4, accidental: '',  quality: 'dim' }, // Gdim
  { letterIndex: 4, accidental: '♯', quality: 'dim' }, // G#dim
  { letterIndex: 5, accidental: '',  quality: 'dim' }, // Adim
  { letterIndex: 5, accidental: '♯', quality: 'dim' }, // A#dim
  { letterIndex: 6, accidental: '',  quality: 'dim' }, // Bdim  (white keys)

  // Augmented triads (1-3-#5) — no all-white-key aug exists, so C/F/G serve as minimal 1-accidental fallback
  { letterIndex: 0, accidental: '',  quality: 'aug', whiteKeyFallback: true }, // Caug  (C-E-G#)
  { letterIndex: 1, accidental: '♭', quality: 'aug' },                         // Dbaug (Db-F-A)
  { letterIndex: 1, accidental: '',  quality: 'aug' },                         // Daug  (D-F#-A#)
  { letterIndex: 2, accidental: '♭', quality: 'aug' },                         // Ebaug (Eb-G-B)
  { letterIndex: 2, accidental: '',  quality: 'aug' },                         // Eaug  (E-G#-B#)
  { letterIndex: 3, accidental: '',  quality: 'aug', whiteKeyFallback: true }, // Faug  (F-A-C#)
  { letterIndex: 4, accidental: '♭', quality: 'aug' },                         // Gbaug (Gb-Bb-D)
  { letterIndex: 4, accidental: '',  quality: 'aug', whiteKeyFallback: true }, // Gaug  (G-B-D#)
  { letterIndex: 5, accidental: '♭', quality: 'aug' },                         // Abaug (Ab-C-E)
  { letterIndex: 5, accidental: '',  quality: 'aug' },                         // Aaug  (A-C#-E#)
  { letterIndex: 6, accidental: '♭', quality: 'aug' }                          // Bbaug (Bb-D-F#)
];

const CHORD_QUALITY_META = {
  major:   { intervals: [0, 4, 7],  diatonic: [0, 2, 4], isSeventh: false, badgeKind: 'Chord' },
  minor:   { intervals: [0, 3, 7],  diatonic: [0, 2, 4], isSeventh: false, badgeKind: 'Chord' },
  dim:     { intervals: [0, 3, 6],  diatonic: [0, 2, 4], isSeventh: false, badgeKind: 'Chord' },
  aug:     { intervals: [0, 4, 8],  diatonic: [0, 2, 4], isSeventh: false, badgeKind: 'Chord' },
  // 7th chords voiced as 3-note shell chords (5th omitted: 1-3-7)
  seventh: { intervals: [0, 4, 10], diatonic: [0, 2, 6], isSeventh: true,  badgeKind: 'Chord' },
  maj7:    { intervals: [0, 4, 11], diatonic: [0, 2, 6], isSeventh: true,  badgeKind: 'Chord' },
  min7:    { intervals: [0, 3, 10], diatonic: [0, 2, 6], isSeventh: true,  badgeKind: 'Chord' }
};

const CHORD_MODE_KEYS = ['major', 'minor', 'seventh', 'maj7', 'min7', 'dim', 'aug'];

const TRIAD_INVERSION_CONFIG = [
  { inversion: 0, label: '',        order: [0, 1, 2], relSteps: [0, 2, 4] }, // Root position (1-3-5)
  { inversion: 1, label: '1st inv', order: [1, 2, 0], relSteps: [0, 2, 5] }, // 1st inversion (3-5-1)
  { inversion: 2, label: '2nd inv', order: [2, 0, 1], relSteps: [0, 3, 5] }  // 2nd inversion (5-1-3)
];

const SEVENTH_INVERSION_CONFIG = [
  { inversion: 1, label: '1st inv', order: [1, 2, 0], relSteps: [0, 4, 5] }, // 1st inversion (3-7-1), e.g. B-F-G
  { inversion: 3, label: '3rd inv', order: [2, 0, 1], relSteps: [0, 1, 3] }  // 3rd inversion (7-1-3), e.g. F-G-B
];

/**
 * Clef definitions:
 * stepOffset = 0 is always Line 1 (bottom line of the 5-line staff).
 * stepOffset = 8 is always Line 5 (top line of the 5-line staff).
 * With N ledger lines below and N ledger lines above (N in 0..4):
 *   minStep = -2 * N
 *   maxStep = 8 + 2 * N
 *
 * Treble Clef:
 *   Line 1 (stepOffset = 0) -> E4 (octave 4, letterIndex 2 -> baseDiatonic = 4*7 + 2 = 30)
 *
 * Bass Clef:
 *   Line 1 (stepOffset = 0) -> G2 (octave 2, letterIndex 4 -> baseDiatonic = 2*7 + 4 = 18)
 */
const CLEF_CONFIG = {
  treble: {
    id: 'treble',
    label: 'Treble Clef (G)',
    baseDiatonic: 30 // E4
  },
  bass: {
    id: 'bass',
    label: 'Bass Clef (F)',
    baseDiatonic: 18 // G2
  }
};

// Monotonic counter for unique SVG mask IDs
let wholeNoteMaskCounter = 0;

// Application State
const state = {
  enabledClefs: new Set(['treble', 'bass']), // checklist of enabled clefs ('treble', 'bass')
  enabledModes: new Set(['major', 'minor', 'seventh']), // checklist of enabled card categories
  ledgerLines: 3,             // 0 | 1 | 2 | 3 | 4
  includeAccidentals: false,  // checkbox state for sharps & flats
  includeInversions: true,    // checkbox state for chord inversions (default ON)
  brokenChords: false,        // checkbox state for block vs broken chord display
  currentCard: null,          // single-note or chord card object
  wrongGhostNotes: [],        // ghost note(s) on staff when user presses wrong key(s)
  cardStartTime: 0,
  hadErrorOnCurrentCard: false,
  isTransitioning: false,
  transitionTimer: null,

  // Active key tracking for simultaneous block chord and sequential broken chord detection
  heldMidiNotes: new Set(),
  staleHeldNotes: new Set(),
  toggledScreenKeys: new Set(),
  brokenStepIndex: 0,
  lastWrongAttemptTime: 0,

  // Session Statistics
  stats: {
    streak: 0,
    bestStreak: 0,
    correctPresses: 0,
    totalPresses: 0,
    responseTimesMs: []
  },

  // Cached DOM references for zero-reflow hot path
  keyElementsByMidi: new Map(),
  whiteKeyElements: [],
  highlightedKeys: new Set(),
  lastRangeKey: '',

  // Web MIDI, BLE MIDI & Screen Wake Lock State
  midiAccess: null,
  selectedInputId: 'all',
  activeInputs: [],
  isConnectingBLE: false,
  bleDevice: null,
  bleCharacteristic: null,
  bleValueHandler: null,
  dotPulseTimer: null,
  wakeLockSentinel: null,
  wakeLockPending: false
};

function accidentalToSemitone(accidental) {
  if (accidental === '♯') return 1;
  if (accidental === '♭') return -1;
  return 0;
}

function semitoneDiffToAccidental(diff) {
  if (diff === 1) return '♯';
  if (diff === -1) return '♭';
  return '';
}

/**
 * Convert a clef and diatonic stepOffset (-8..16) + accidental ('', '♯', '♭')
 * into a complete note object with exact MIDI number.
 */
function buildNoteFromStep(clefId, stepOffset, accidental = '') {
  const cfg = CLEF_CONFIG[clefId];
  const diatonicAbs = cfg.baseDiatonic + stepOffset;
  const octave = Math.floor(diatonicAbs / 7);
  const letterIndex = ((diatonicAbs % 7) + 7) % 7;
  const letter = NATURAL_LETTERS[letterIndex];
  const baseSemitone = NATURAL_SEMITONES[letterIndex];
  const accidentalOffset = accidentalToSemitone(accidental);

  const midi = (octave + 1) * 12 + baseSemitone + accidentalOffset;
  const displayName = `${letter}${accidental}${octave}`;

  return {
    clef: clefId,
    stepOffset,
    letter,
    letterIndex,
    octave,
    accidental,
    midi,
    displayName
  };
}

/**
 * Build the diatonically spelled pitch-class voices for any supported chord quality.
 */
function buildChordVoices(spec) {
  const meta = CHORD_QUALITY_META[spec.quality];
  const rootSemitone =
    (NATURAL_SEMITONES[spec.letterIndex] + accidentalToSemitone(spec.accidental) + 12) % 12;

  const voices = meta.diatonic.map((dOff, idx) => {
    const letterIndex = (spec.letterIndex + dOff) % 7;
    const naturalSemi = NATURAL_SEMITONES[letterIndex];
    const targetSemi = (rootSemitone + meta.intervals[idx]) % 12;
    const diff = ((targetSemi - naturalSemi) + 18) % 12 - 6;
    const accidental = semitoneDiffToAccidental(diff);
    return {
      letterIndex,
      letter: NATURAL_LETTERS[letterIndex],
      accidental,
      pitchName: `${NATURAL_LETTERS[letterIndex]}${accidental}`
    };
  });

  const hasAccidentals = voices.some((v) => v.accidental !== '');
  const preferFlat = voices.some((v) => v.accidental === '♭') && !voices.some((v) => v.accidental === '♯');
  const rootName = voices[0].pitchName;

  let chordName;
  let shortSymbol;
  switch (spec.quality) {
    case 'major':
      chordName = `${rootName} Major`;
      shortSymbol = rootName;
      break;
    case 'minor':
      chordName = `${rootName} Minor`;
      shortSymbol = `${rootName}m`;
      break;
    case 'dim':
      chordName = `${rootName} Dim`;
      shortSymbol = `${rootName}°`;
      break;
    case 'aug':
      chordName = `${rootName} Aug`;
      shortSymbol = `${rootName}+`;
      break;
    case 'seventh':
      chordName = `${rootName}7`;
      shortSymbol = `${rootName}7`;
      break;
    case 'maj7':
      chordName = `${rootName}maj7`;
      shortSymbol = `${rootName}maj7`;
      break;
    case 'min7':
      chordName = `${rootName}m7`;
      shortSymbol = `${rootName}m7`;
      break;
    default:
      chordName = rootName;
      shortSymbol = rootName;
  }

  return {
    voices,
    hasAccidentals,
    whiteKeyFallback: Boolean(spec.whiteKeyFallback),
    preferFlat,
    rootName,
    quality: spec.quality,
    isSeventh: meta.isSeventh,
    chordName,
    shortSymbol,
    badgeKind: meta.badgeKind
  };
}

const CHORD_DEFINITIONS = CHORD_ROOT_SPECS.map(buildChordVoices);

/**
 * Compute step bounds, MIDI range, and human-readable label for a clef + N ledger lines (0..4).
 */
function getClefStepBounds(clefId, ledgerLines = state.ledgerLines) {
  const n = Math.max(0, Math.min(4, Number(ledgerLines) || 0));
  const minStep = -2 * n;
  const maxStep = 8 + 2 * n;
  const lowNote = buildNoteFromStep(clefId, minStep, '');
  const highNote = buildNoteFromStep(clefId, maxStep, '');
  const ledgerDesc =
    n === 0 ? 'staff only' : n === 1 ? '1 ledger line' : `${n} ledger lines`;

  return {
    minStep,
    maxStep,
    minMidi: lowNote.midi,
    maxMidi: highNote.midi,
    rangeDescription: `${lowNote.displayName} – ${highNote.displayName} (${ledgerDesc})`
  };
}

/**
 * Convert any MIDI note number (21..108) to a readable note name.
 * Uses the current card's accidental preference if applicable.
 */
function midiToNoteName(midi, preferFlat = false) {
  const octave = Math.floor(midi / 12) - 1;
  const semitone = ((midi % 12) + 12) % 12;
  const sharpNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const flatNames  = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const name = preferFlat ? flatNames[semitone] : sharpNames[semitone];
  return `${name}${octave}`;
}

/**
 * Map a MIDI note back to a staff stepOffset on the given clef so we can
 * display a ghost indicator on the staff when the user presses a wrong key.
 */
function midiToStaffPosition(midi, clefId, preferFlat = false) {
  const octave = Math.floor(midi / 12) - 1;
  const semitone = ((midi % 12) + 12) % 12;

  // Map semitone (0..11) to (letterIndex, accidentalSymbol)
  const sharpMap = [
    [0, ''],  [0, '♯'], [1, ''],  [1, '♯'], [2, ''],
    [3, ''],  [3, '♯'], [4, ''],  [4, '♯'], [5, ''],  [5, '♯'], [6, '']
  ];
  const flatMap = [
    [0, ''],  [1, '♭'], [1, ''],  [2, '♭'], [2, ''],
    [3, ''],  [4, '♭'], [4, ''],  [5, '♭'], [5, ''],  [6, '♭'], [6, '']
  ];

  const [letterIndex, accidental] = preferFlat ? flatMap[semitone] : sharpMap[semitone];
  const diatonicAbs = octave * 7 + letterIndex;
  const stepOffset = diatonicAbs - CLEF_CONFIG[clefId].baseDiatonic;

  return {
    midi,
    stepOffset,
    accidental,
    displayName: midiToNoteName(midi, preferFlat)
  };
}

/**
 * Generate the pool of single-note candidate flashcards for a clef, ledger count, and accidental setting.
 */
function getSingleNoteCandidatePool(clefId, includeAccidentals, ledgerLines = state.ledgerLines) {
  const { minStep, maxStep } = getClefStepBounds(clefId, ledgerLines);
  const naturals = [];
  const accidentals = [];

  const wrapSingleNote = (note) => ({
    ...note,
    type: 'note',
    notes: [note],
    midiSet: new Set([note.midi]),
    preferFlat: note.accidental === '♭',
    cardKey: `note:${note.clef}:${note.midi}:${note.accidental}`
  });

  for (let step = minStep; step <= maxStep; step++) {
    const natNote = buildNoteFromStep(clefId, step, '');
    naturals.push(wrapSingleNote(natNote));

    if (includeAccidentals) {
      if (SHARP_CAPABLE_INDICES.has(natNote.letterIndex)) {
        accidentals.push(wrapSingleNote(buildNoteFromStep(clefId, step, '♯')));
      }
      if (FLAT_CAPABLE_INDICES.has(natNote.letterIndex)) {
        accidentals.push(wrapSingleNote(buildNoteFromStep(clefId, step, '♭')));
      }
    }
  }

  return { naturals, accidentals };
}

/**
 * Generate candidate chord flashcards for a specific quality ('major', 'minor', 'seventh', 'maj7', 'min7', 'dim', 'aug').
 * If strict staff bounds yield zero voicings (e.g. Bass clef, 0 ledger lines, root-position Maj7 only),
 * automatically expands stepMargin by 1 step (into the adjacent staff space) so no valid selection is ever empty.
 */
function getChordCandidatePoolForQuality(
  clefId,
  quality,
  includeAccidentals,
  includeInversions,
  ledgerLines = state.ledgerLines
) {
  const buildWithMargin = (stepMargin) => {
    const bounds = getClefStepBounds(clefId, ledgerLines);
    const minStep = bounds.minStep - stepMargin;
    const maxStep = bounds.maxStep + stepMargin;
    const baseDiatonic = CLEF_CONFIG[clefId].baseDiatonic;

    const naturals = [];
    const accidentals = [];

    for (const def of CHORD_DEFINITIONS) {
      if (def.quality !== quality) continue;
      if (!includeAccidentals && def.hasAccidentals && !def.whiteKeyFallback) continue;

      const invTable = def.isSeventh ? SEVENTH_INVERSION_CONFIG : TRIAD_INVERSION_CONFIG;
      const allowedInversions = includeInversions ? invTable : [invTable[0]];

      for (const invCfg of allowedInversions) {
        const orderedVoices = invCfg.order.map((idx) => def.voices[idx]);
        const span = invCfg.relSteps[invCfg.relSteps.length - 1];
        const maxBassStep = maxStep - span;

        for (let bassStep = minStep; bassStep <= maxBassStep; bassStep++) {
          const bassDiatonic = baseDiatonic + bassStep;
          const bassLetterIdx = ((bassDiatonic % 7) + 7) % 7;
          if (bassLetterIdx !== orderedVoices[0].letterIndex) continue;

          const notes = invCfg.relSteps.map((rel, i) =>
            buildNoteFromStep(clefId, bassStep + rel, orderedVoices[i].accidental)
          );

          // Keep close-position chords in a clear, idiomatic piano register (F2 = MIDI 41 .. C8 = 108)
          // so Bass clef chords avoid muddy sub-bass clusters while keeping single-note bass range intact.
          if (notes[0].midi < 41 || notes[notes.length - 1].midi > 108) continue;

          const bassPitchName = orderedVoices[0].pitchName;
          const slashSymbol = invCfg.inversion > 0 ? `${def.shortSymbol}/${bassPitchName}` : def.shortSymbol;
          const displayName =
            invCfg.inversion > 0
              ? `${def.chordName} (${invCfg.label} • ${slashSymbol})`
              : def.chordName;
          const badgeTitle =
            invCfg.inversion > 0 ? `${def.chordName} (${invCfg.label})` : def.chordName;

          const card = {
            type: 'chord',
            clef: clefId,
            notes,
            midiSet: new Set(notes.map((n) => n.midi)),
            rootName: def.rootName,
            quality: def.quality,
            isSeventh: def.isSeventh,
            badgeKind: def.badgeKind,
            inversion: invCfg.inversion,
            inversionLabel: invCfg.label,
            chordName: def.chordName,
            slashSymbol,
            badgeTitle,
            displayName,
            notesDisplay: notes.map((n) => n.displayName).join(' · '),
            preferFlat: def.preferFlat,
            cardKey: `chord:${clefId}:${def.chordName}:${invCfg.inversion}:${notes[0].midi}`
          };

          if (def.hasAccidentals && includeAccidentals) {
            accidentals.push(card);
          } else {
            naturals.push(card);
          }
        }
      }
    }

    return { naturals, accidentals };
  };

  let result = buildWithMargin(0);
  if (result.naturals.length === 0 && result.accidentals.length === 0) {
    result = buildWithMargin(1);
  }
  return result;
}

/**
 * Generate candidate chord pools grouped across all 7 supported chord qualities.
 */
function getChordCandidatePoolsByQuality(
  clefId,
  includeAccidentals,
  includeInversions,
  ledgerLines = state.ledgerLines
) {
  const pools = {};
  for (const quality of CHORD_MODE_KEYS) {
    pools[quality] = getChordCandidatePoolForQuality(
      clefId,
      quality,
      includeAccidentals,
      includeInversions,
      ledgerLines
    );
  }
  return pools;
}

/**
 * Pick a new random flashcard evenly across all checked checklist items, avoiding immediate repeats.
 */
function pickRandomCard() {
  const activeClefs = Array.from(state.enabledClefs);
  const chosenClef =
    activeClefs.length > 0
      ? activeClefs[Math.floor(Math.random() * activeClefs.length)]
      : 'treble';

  const activeModes = Array.from(state.enabledModes);
  const chosenMode =
    activeModes.length > 0
      ? activeModes[Math.floor(Math.random() * activeModes.length)]
      : 'major';

  let pool;
  if (chosenMode === 'notes') {
    const { naturals, accidentals } = getSingleNoteCandidatePool(
      chosenClef,
      state.includeAccidentals,
      state.ledgerLines
    );
    pool = naturals;
    // When sharps & flats are enabled, give ~45% chance of a sharp/flat note and ~55% natural
    if (state.includeAccidentals && accidentals.length > 0) {
      pool = Math.random() < 0.45 ? accidentals : naturals;
    }
  } else {
    const bucket = getChordCandidatePoolForQuality(
      chosenClef,
      chosenMode,
      state.includeAccidentals,
      state.includeInversions,
      state.ledgerLines
    );
    pool = bucket.naturals;
    if (state.includeAccidentals && bucket.accidentals.length > 0) {
      // Favor chromatic chords (~70%) when sharps & flats are enabled, or 100% if no all-natural bucket
      pool = bucket.naturals.length === 0 || Math.random() < 0.7 ? bucket.accidentals : bucket.naturals;
    }
  }

  let candidate = pool[Math.floor(Math.random() * pool.length)];

  // Prevent showing the exact same card twice in a row
  if (state.currentCard && pool.length > 1) {
    let safety = 0;
    while (safety < 15 && candidate.cardKey === state.currentCard.cardKey) {
      candidate = pool[Math.floor(Math.random() * pool.length)];
      safety++;
    }
  }

  return candidate;
}

/**
 * Return the set of MIDI notes currently active for the current card
 * (physical MIDI keys struck since card load + on-screen toggled keys).
 */
function getActiveHeldNotes() {
  const active = new Set();
  state.heldMidiNotes.forEach((midi) => {
    if (!state.staleHeldNotes.has(midi)) {
      active.add(midi);
    }
  });
  state.toggledScreenKeys.forEach((midi) => {
    active.add(midi);
  });
  return active;
}

/**
 * Return the default waiting feedback prompt for the given card.
 */
function getWaitingPromptForCard(card) {
  if (card.type === 'chord') {
    const count = card.notes.length;
    if (state.brokenChords) {
      return {
        main: 'Play the broken chord left to right',
        detail: `${count} notes in order (0/${count} played)`
      };
    }
    return {
      main: 'Play the chord on your Roland FP-30X',
      detail: `Hold all ${count} keys simultaneously`
    };
  }
  return {
    main: 'Play the note on your Roland FP-30X',
    detail: ''
  };
}

/**
 * Keep the piano monitor helper text in sync with the active card and chord display mode.
 */
function syncPianoSubtitle() {
  const subtitleEl = document.getElementById('piano-subtitle');
  if (!subtitleEl || !state.currentCard) return;

  if (state.currentCard.type === 'chord') {
    const count = state.currentCard.notes.length;
    subtitleEl.textContent = state.brokenChords
      ? `Amber bar = active clef range • Tap ${count} keys in order (low to high)`
      : `Amber bar = active clef range • Tap ${count} keys to build chord`;
  } else {
    subtitleEl.textContent = 'Amber bar = active clef range • Tap keys to test';
  }
}

/**
 * Advance to the next flashcard and render it on the SVG staff.
 */
function nextFlashcard(clearHeldState = false) {
  if (state.transitionTimer) {
    clearTimeout(state.transitionTimer);
    state.transitionTimer = null;
  }
  state.isTransitioning = false;
  state.hadErrorOnCurrentCard = false;
  state.wrongGhostNotes = [];
  state.lastWrongAttemptTime = 0;
  state.brokenStepIndex = 0;
  state.toggledScreenKeys.clear();

  if (clearHeldState) {
    state.heldMidiNotes.clear();
    state.staleHeldNotes.clear();
  } else {
    // Ignore any physical keys still held down from the previous card until released/re-struck
    state.staleHeldNotes = new Set(state.heldMidiNotes);
  }

  state.currentCard = pickRandomCard();
  state.cardStartTime = performance.now();

  clearPianoKeyHighlights();
  updatePianoRangeIndicators();
  renderFlashcard();
  syncPianoSubtitle();

  const prompt = getWaitingPromptForCard(state.currentCard);
  setFeedbackBanner('waiting', prompt.main, prompt.detail);
}

/**
 * Compute compact, optically spaced horizontal x-positions for a broken (arpeggiated) chord.
 * Mirrors engraved sheet music: tight spacing between natural eighth notes, expanding only
 * when the following note carries a sharp or flat accidental.
 */
function computeBrokenNoteXPositions(notes) {
  const positions = new Map();
  if (notes.length === 0) return positions;

  const baseSpacing = 46;
  const accidentalExtra = 14;
  const xs = [0];

  for (let i = 1; i < notes.length; i++) {
    const gap = notes[i].accidental ? baseSpacing + accidentalExtra : baseSpacing;
    xs.push(xs[i - 1] + gap);
  }

  // Center the beamed group comfortably inside the staff area (between clef ~122 and right barline 486)
  const totalSpan = xs[xs.length - 1];
  const targetCenter = notes[0].accidental ? 262 : 254;
  const startX = Math.max(166, Math.round(targetCenter - totalSpan / 2));

  notes.forEach((note, idx) => {
    positions.set(note, startX + xs[idx]);
  });
  return positions;
}

/**
 * Compute horizontal x-positions for stacked whole notes.
 * When two notes form an adjacent second (1 diatonic step apart, e.g., in 7th chord inversions),
 * displace the upper note right by +25px so the oval noteheads kiss cleanly without overlapping.
 */
function computeNoteheadXPositions(notes, baseX) {
  const sortedAsc = [...notes].sort((a, b) => a.stepOffset - b.stepOffset);
  const positions = new Map();
  let prevShifted = false;

  for (let i = 0; i < sortedAsc.length; i++) {
    const note = sortedAsc[i];
    if (i > 0 && note.stepOffset - sortedAsc[i - 1].stepOffset === 1 && !prevShifted) {
      positions.set(note, baseX + 25);
      prevShifted = true;
    } else {
      positions.set(note, baseX);
      prevShifted = false;
    }
  }

  return positions;
}

/**
 * Compute horizontal column offsets for stacked accidentals so they never overlap vertically.
 * Returns a Map of note -> x-coordinate.
 */
function computeAccidentalPositions(notesWithAcc, baseX, stepToY) {
  const positions = new Map();
  if (notesWithAcc.length === 0) return positions;

  // Standard music engraving order: highest note first, lowest second, then inner notes top-down
  const sortedDesc = [...notesWithAcc].sort((a, b) => b.stepOffset - a.stepOffset);
  let ordered = sortedDesc;
  if (sortedDesc.length >= 3) {
    ordered = [
      sortedDesc[0],
      sortedDesc[sortedDesc.length - 1],
      ...sortedDesc.slice(1, -1)
    ];
  }

  // Vertical bounding box relative to noteY for each accidental glyph
  const getBounds = (note) => {
    const y = stepToY(note.stepOffset);
    if (note.accidental === '♭') {
      return { top: y - 26, bottom: y + 9 };
    }
    return { top: y - 19, bottom: y + 19 };
  };

  const columns = []; // each column holds an array of { top, bottom }
  const padding = 2;
  const colStep = 22;

  for (const note of ordered) {
    const box = getBounds(note);
    let colIdx = 0;
    while (colIdx < columns.length) {
      const collides = columns[colIdx].some(
        (existing) => !(box.bottom + padding <= existing.top || box.top >= existing.bottom + padding)
      );
      if (!collides) break;
      colIdx++;
    }
    if (!columns[colIdx]) columns[colIdx] = [];
    columns[colIdx].push(box);
    positions.set(note, baseX - colIdx * colStep);
  }

  return positions;
}

/**
 * Render the musical staff, clef, ledger lines, accidentals, and whole note(s) in SVG.
 */
function renderFlashcard(revealCorrect = false) {
  const svg = document.getElementById('staff-svg');
  const card = state.currentCard;
  if (!svg || !card) return;

  const clefCfg = CLEF_CONFIG[card.clef];
  const bounds = getClefStepBounds(card.clef, state.ledgerLines);
  document.getElementById('current-clef-label').textContent = clefCfg.label;
  document.getElementById('current-range-tag').textContent = bounds.rangeDescription;

  const isBrokenChord = card.type === 'chord' && state.brokenChords;

  const typeBadge = document.getElementById('card-type-badge');
  if (typeBadge) {
    if (card.type === 'chord') {
      typeBadge.textContent = isBrokenChord ? 'Broken Chord' : card.badgeKind;
      typeBadge.classList.remove('is-hidden');
    } else {
      typeBadge.classList.add('is-hidden');
    }
  }

  // Staff geometry constants (viewBox: 0 0 520 310)
  const staffLeft = 36;
  const staffRight = 492;
  const baseLineY = 195; // Line 1 (bottom staff line, stepOffset = 0)
  const stepSize = 10;   // 10px per diatonic step (20px between staff lines)
  const noteX = 246;     // Horizontal center for the main column of whole note(s)

  const stepToY = (step) => baseLineY - step * stepSize;

  let parts = [];

  // 1. Subtle staff paper background guides & double barlines
  parts.push(`
    <line x1="${staffLeft}" y1="${stepToY(8)}" x2="${staffLeft}" y2="${stepToY(0)}" stroke="#1e1d1a" stroke-width="2.5" />
    <line x1="${staffRight - 6}" y1="${stepToY(8)}" x2="${staffRight - 6}" y2="${stepToY(0)}" stroke="#1e1d1a" stroke-width="1.5" />
    <line x1="${staffRight}" y1="${stepToY(8)}" x2="${staffRight}" y2="${stepToY(0)}" stroke="#1e1d1a" stroke-width="4" />
  `);

  // 2. Five main staff lines (steps 0, 2, 4, 6, 8)
  for (let s = 0; s <= 8; s += 2) {
    const y = stepToY(s);
    parts.push(
      `<line x1="${staffLeft}" y1="${y}" x2="${staffRight}" y2="${y}" stroke="#1e1d1a" stroke-width="1.8" />`
    );
  }

  // 3. Clef SVG symbol (Treble or Bass)
  if (card.clef === 'treble') {
    parts.push(renderTrebleClefSVG(staffLeft + 24, baseLineY));
  } else {
    parts.push(renderBassClefSVG(staffLeft + 22, baseLineY));
  }

  // Compute notehead x-positions (sequential for broken chords; stacked for block chords)
  const noteXPositions = isBrokenChord
    ? computeBrokenNoteXPositions(card.notes)
    : computeNoteheadXPositions(card.notes, noteX);
  const minTargetNoteX = Math.min(...card.notes.map((n) => noteXPositions.get(n)));
  const maxTargetNoteX = Math.max(...card.notes.map((n) => noteXPositions.get(n)));

  // 4. Optional ghost note(s) if the user pressed wrong key(s) within visible range (-9..17)
  if (state.wrongGhostNotes.length > 0 && !revealCorrect) {
    const visibleGhosts = state.wrongGhostNotes.filter(
      (g) => g.stepOffset >= -9 && g.stepOffset <= 17
    );
    if (visibleGhosts.length > 0) {
      const ghostX = isBrokenChord ? Math.min(416, maxTargetNoteX + 82) : maxTargetNoteX + 94;
      const ghostXPos = computeNoteheadXPositions(visibleGhosts, ghostX);
      const ghostsWithX = visibleGhosts.map((g) => ({
        stepOffset: g.stepOffset,
        x: ghostXPos.get(g)
      }));
      parts.push(renderLedgerLinesForNotesSVG(ghostsWithX, stepToY, '#dc2626', 0.45));

      const ghostAccNotes = visibleGhosts.filter((g) => g.accidental);
      const ghostAccPos = computeAccidentalPositions(ghostAccNotes, ghostX - 28, stepToY);
      for (const ghost of visibleGhosts) {
        const ghostY = stepToY(ghost.stepOffset);
        if (ghost.accidental) {
          parts.push(
            renderAccidentalSVG(ghost.accidental, ghostAccPos.get(ghost), ghostY, '#dc2626', 0.65)
          );
        }
        parts.push(renderWholeNoteSVG(ghostXPos.get(ghost), ghostY, '#dc2626', 0.55));
      }

      const lowestGhostStep = Math.min(...visibleGhosts.map((g) => g.stepOffset));
      const labelY = Math.min(298, stepToY(lowestGhostStep) + 28);
      const playedLabel = visibleGhosts.map((g) => g.displayName).join(', ');
      parts.push(`
        <text x="${ghostX}" y="${labelY}" text-anchor="middle" fill="#b91c1c"
              font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">
          Played: ${playedLabel}
        </text>
      `);
    }
  }

  // 5. Deduplicated ledger lines for the target note(s), extending cleanly for displaced seconds
  const targetNotesWithX = card.notes.map((n) => ({
    stepOffset: n.stepOffset,
    x: noteXPositions.get(n)
  }));
  parts.push(renderLedgerLinesForNotesSVG(targetNotesWithX, stepToY, '#1e1d1a', 1));

  // Determine per-note match state (for live chord feedback as keys are held or stepped through)
  const activeHeld = card.type === 'chord' && !isBrokenChord && !revealCorrect ? getActiveHeldNotes() : null;
  const getNoteColor = (note, idx) => {
    if (revealCorrect) return '#15803d';
    if (isBrokenChord) {
      return idx < state.brokenStepIndex ? '#15803d' : '#181715';
    }
    if (activeHeld && activeHeld.has(note.midi)) return '#15803d';
    return '#181715';
  };

  // 6. Accidentals (♯ or ♭)
  if (isBrokenChord) {
    card.notes.forEach((note, idx) => {
      if (!note.accidental) return;
      const noteY = stepToY(note.stepOffset);
      parts.push(
        renderAccidentalSVG(note.accidental, noteXPositions.get(note) - 26, noteY, getNoteColor(note, idx), 1)
      );
    });
  } else {
    const noteIndexMap = new Map(card.notes.map((n, i) => [n, i]));
    const notesWithAcc = card.notes.filter((n) => n.accidental);
    const accPositions = computeAccidentalPositions(notesWithAcc, noteX - 32, stepToY);
    for (const note of notesWithAcc) {
      const noteY = stepToY(note.stepOffset);
      parts.push(
        renderAccidentalSVG(
          note.accidental,
          accPositions.get(note),
          noteY,
          getNoteColor(note, noteIndexMap.get(note)),
          1
        )
      );
    }
  }

  // 7. Engraved Notes (beamed eighth notes for broken chords; whole notes for single/block chords)
  let brokenVisualTopY = null;
  let brokenVisualBottomY = null;

  if (isBrokenChord) {
    const minStep = card.notes[0].stepOffset;
    const maxStep = card.notes[card.notes.length - 1].stepOffset;
    // Standard engraving rule: middle staff line (stepOffset = 4) determines stem direction
    const stemUp = minStep + maxStep < 8;
    const stemDx = stemUp ? 11.1 : -11.1;
    const stemStartDy = stemUp ? -2.0 : 2.0;
    const stemWidth = 2.4;
    const stemHalf = stemWidth / 2;
    const beamThickness = 7.5;
    const minStemLen = 48;
    const targetStemLen = 60;

    const noteMetas = card.notes.map((note, idx) => {
      const cx = noteXPositions.get(note);
      const cy = stepToY(note.stepOffset);
      return {
        note,
        idx,
        cx,
        cy,
        stemX: cx + stemDx,
        color: getNoteColor(note, idx)
      };
    });

    const firstMeta = noteMetas[0];
    const lastMeta = noteMetas[noteMetas.length - 1];
    const stemSpanX = Math.max(1, lastMeta.stemX - firstMeta.stemX);
    const maxBeamDeltaY = Math.min(22, stemSpanX * 0.22);
    const beamDeltaY = Math.max(-maxBeamDeltaY, Math.min(maxBeamDeltaY, (lastMeta.cy - firstMeta.cy) * 0.45));
    const midStemX = (firstMeta.stemX + lastMeta.stemX) / 2;
    let baseMidBeamY = (firstMeta.cy + lastMeta.cy) / 2 + (stemUp ? -targetStemLen : targetStemLen);

    const rawBeamYAt = (x, midY) => midY + ((x - midStemX) / stemSpanX) * beamDeltaY;

    // Shift beam parallel if any notehead would end up with too short a stem
    if (stemUp) {
      let minShift = 0;
      for (const m of noteMetas) {
        const needed = m.cy - minStemLen - rawBeamYAt(m.stemX, baseMidBeamY);
        if (needed < minShift) minShift = needed;
      }
      baseMidBeamY += minShift;
    } else {
      let maxShift = 0;
      for (const m of noteMetas) {
        const needed = m.cy + minStemLen - rawBeamYAt(m.stemX, baseMidBeamY);
        if (needed > maxShift) maxShift = needed;
      }
      baseMidBeamY += maxShift;
    }

    const beamYAt = (x) => Math.max(16, Math.min(294, rawBeamYAt(x, baseMidBeamY)));

    const xLeft = firstMeta.stemX - stemHalf;
    const xRight = lastMeta.stemX + stemHalf;
    const yLeftOuter = beamYAt(xLeft);
    const yRightOuter = beamYAt(xRight);
    const innerOffset = stemUp ? beamThickness : -beamThickness;
    const beamColor = revealCorrect ? '#15803d' : '#181715';

    // Draw noteheads, stems, and connecting beam
    for (const m of noteMetas) {
      const tipY = beamYAt(m.stemX);
      const stemTipEndY = stemUp ? tipY + 1.0 : tipY - 1.0;
      parts.push(
        `<line x1="${m.stemX}" y1="${m.cy + stemStartDy}" x2="${m.stemX}" y2="${stemTipEndY}" stroke="${m.color}" stroke-width="${stemWidth}" stroke-linecap="butt" />`
      );
      parts.push(renderFilledNoteheadSVG(m.cx, m.cy, m.color, 1));
    }

    parts.push(
      `<polygon points="${xLeft},${yLeftOuter} ${xRight},${yRightOuter} ${xRight},${yRightOuter + innerOffset} ${xLeft},${yLeftOuter + innerOffset}" fill="${beamColor}" />`
    );

    const beamYs = [yLeftOuter, yRightOuter, yLeftOuter + innerOffset, yRightOuter + innerOffset];
    brokenVisualTopY = Math.min(...noteMetas.map((m) => m.cy - 11), ...beamYs);
    brokenVisualBottomY = Math.max(...noteMetas.map((m) => m.cy + 11), ...beamYs);
  } else {
    card.notes.forEach((note, idx) => {
      const noteY = stepToY(note.stepOffset);
      parts.push(renderWholeNoteSVG(noteXPositions.get(note), noteY, getNoteColor(note, idx), 1));
    });
  }

  // Subtle cursor bar under the next expected note in broken chord mode
  if (isBrokenChord && !revealCorrect && state.brokenStepIndex < card.notes.length) {
    const activeNote = card.notes[state.brokenStepIndex];
    const activeX = noteXPositions.get(activeNote);
    const markerY = Math.min(298, Math.max(stepToY(0), brokenVisualBottomY) + 18);
    parts.push(
      `<rect x="${activeX - 12}" y="${markerY}" width="24" height="3.5" rx="1.75" fill="#d97706" />`
    );
  }

  // 8. Note / Chord name badge on reveal/success
  if (revealCorrect) {
    if (card.type === 'chord') {
      const titleText = card.badgeTitle;
      const subText = card.notesDisplay;
      const subFontSize = card.isSeventh ? 10.0 : 10.8;
      const subCharWidth = card.isSeventh ? 6.2 : 6.8;
      const estWidth = Math.max(titleText.length * 8.4 + 22, subText.length * subCharWidth + 20, 126);
      const badgeWidth = Math.min(188, Math.round(estWidth));

      let badgeX;
      let badgeY;
      if (isBrokenChord) {
        const centerX = (minTargetNoteX + maxTargetNoteX) / 2;
        badgeX = Math.max(120, Math.min(staffRight - badgeWidth - 10, Math.round(centerX - badgeWidth / 2)));
        const spaceAbove = brokenVisualTopY - 8;
        const spaceBelow = 304 - brokenVisualBottomY;
        if (spaceAbove >= 56 && (spaceAbove >= spaceBelow || spaceBelow < 56)) {
          badgeY = 34;
        } else if (spaceBelow >= 56) {
          badgeY = 276;
        } else {
          badgeY = spaceAbove >= spaceBelow ? 26 : 284;
        }
      } else {
        const avgStep = (card.notes[0].stepOffset + card.notes[card.notes.length - 1].stepOffset) / 2;
        badgeY = Math.max(44, Math.min(266, stepToY(avgStep)));
        badgeX = Math.min(maxTargetNoteX + 30, staffRight - badgeWidth - 10);
      }

      parts.push(`
        <g transform="translate(${badgeX}, ${badgeY})">
          <rect x="0" y="-23" width="${badgeWidth}" height="46" rx="8" fill="#15803d" />
          <text x="${badgeWidth / 2}" y="-3" text-anchor="middle" fill="#ffffff"
                font-family="Plus Jakarta Sans, sans-serif" font-size="13.5" font-weight="700">
            ${titleText}
          </text>
          <text x="${badgeWidth / 2}" y="14" text-anchor="middle" fill="#dcfce7"
                font-family="JetBrains Mono, monospace" font-size="${subFontSize}" font-weight="600">
            ${subText}
          </text>
        </g>
      `);
    } else {
      const noteY = stepToY(card.stepOffset);
      parts.push(`
        <g transform="translate(${noteX + 38}, ${noteY})">
          <rect x="0" y="-14" width="64" height="28" rx="6" fill="#15803d" />
          <text x="32" y="5" text-anchor="middle" fill="#ffffff"
                font-family="JetBrains Mono, monospace" font-size="14" font-weight="700">
            ${card.displayName}
          </text>
        </g>
      `);
    }
  }

  svg.innerHTML = parts.join('\n');
}

/**
 * Draw deduplicated ledger lines for positioned notes ({ stepOffset, x }),
 * extending each line horizontally whenever a displaced second-interval notehead needs it.
 */
function renderLedgerLinesForNotesSVG(notesWithX, stepToY, color = '#1e1d1a', opacity = 1) {
  if (!notesWithX || notesWithX.length === 0) return '';
  const ledgerRanges = new Map(); // step -> { minX, maxX }

  const registerStep = (step, x) => {
    const existing = ledgerRanges.get(step);
    if (!existing) {
      ledgerRanges.set(step, { minX: x, maxX: x });
    } else {
      if (x < existing.minX) existing.minX = x;
      if (x > existing.maxX) existing.maxX = x;
    }
  };

  for (const { stepOffset, x } of notesWithX) {
    if (stepOffset <= -2) {
      for (let s = -2; s >= stepOffset; s -= 2) {
        registerStep(s, x);
      }
    } else if (stepOffset >= 10) {
      for (let s = 10; s <= stepOffset; s += 2) {
        registerStep(s, x);
      }
    }
  }

  const lines = [];
  const halfWidth = 24;
  ledgerRanges.forEach(({ minX, maxX }, s) => {
    const y = stepToY(s);
    lines.push(
      `<line x1="${minX - halfWidth}" y1="${y}" x2="${maxX + halfWidth}" y2="${y}" stroke="${color}" stroke-width="2.2" stroke-linecap="round" opacity="${opacity}" />`
    );
  });
  return lines.join('\n');
}

/**
 * Render an authentic engraved whole note (semibreve):
 * Outer horizontal ellipse with an angled hollow inner ellipse.
 */
function renderWholeNoteSVG(cx, cy, color = '#181715', opacity = 1) {
  wholeNoteMaskCounter = (wholeNoteMaskCounter + 1) % 1000000;
  const maskId = `whole-note-cutout-${wholeNoteMaskCounter}`;
  return `
    <g opacity="${opacity}">
      <defs>
        <mask id="${maskId}">
          <rect x="${cx - 25}" y="${cy - 20}" width="50" height="40" fill="white" />
          <ellipse cx="${cx}" cy="${cy}" rx="7.2" ry="5.1"
                   transform="rotate(-24 ${cx} ${cy})" fill="black" />
        </mask>
      </defs>
      <ellipse cx="${cx}" cy="${cy}" rx="13.8" ry="9.2"
               fill="${color}" mask="url(#${maskId})" />
    </g>
  `;
}

/**
 * Render an authentic tilted filled notehead for beamed eighth notes.
 */
function renderFilledNoteheadSVG(cx, cy, color = '#181715', opacity = 1) {
  return `
    <ellipse cx="${cx}" cy="${cy}" rx="12.5" ry="8.4"
             transform="rotate(-20 ${cx} ${cy})"
             fill="${color}" opacity="${opacity}" />
  `;
}

/**
 * Render Sharp (♯) or Flat (♭) using crisp SVG vector geometry aligned to (x, noteY).
 */
function renderAccidentalSVG(accidental, x, noteY, color = '#181715', opacity = 1) {
  if (accidental === '♯') {
    // Sharp sign centered on (x, noteY)
    return `
      <g transform="translate(${x}, ${noteY})" opacity="${opacity}" stroke="${color}" fill="none">
        <line x1="-4.5" y1="-18" x2="-4.5" y2="19" stroke-width="2.1" stroke-linecap="round" />
        <line x1="4.5" y1="-19" x2="4.5" y2="18" stroke-width="2.1" stroke-linecap="round" />
        <line x1="-10" y1="-5" x2="10" y2="-9" stroke-width="4.2" stroke-linecap="round" />
        <line x1="-10" y1="8" x2="10" y2="4" stroke-width="4.2" stroke-linecap="round" />
      </g>
    `;
  }
  if (accidental === '♭') {
    // Flat sign with stem on the left and belly centered precisely on noteY
    return `
      <g transform="translate(${x}, ${noteY})" opacity="${opacity}">
        <line x1="-6" y1="-26" x2="-6" y2="9" stroke="${color}" stroke-width="2.3" stroke-linecap="round" />
        <path d="M -6 -3 C 2 -10, 11 -5, 9 3 C 7 9, -1 10, -6 9"
              fill="none" stroke="${color}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" />
      </g>
    `;
  }
  return '';
}

/**
 * Render Treble Clef (G Clef) aligned so the G4 spiral centers on Line 2 (baseLineY - 20).
 */
function renderTrebleClefSVG(x, baseLineY) {
  // Staff spans y = baseLineY - 80 (Line 5 = 110) to baseLineY (Line 1 = 190).
  // Line 2 (G4) is at baseLineY - 20 = 170.
  const gLineY = baseLineY - 20;
  return `
    <g transform="translate(${x + 22}, ${gLineY})" fill="none" stroke="#1e1d1a">
      <!-- Main vertical spine from bottom hook up through top loop -->
      <path d="
        M -6 38
        C -14 38, -18 31, -13 25
        C -9 20, -2 23, -2 29
        C -2 34, -8 37, -4 38
        C 3 38, 6 30, 5 18
        L -3 -68
        C -4 -82, 6 -92, 12 -82
        C 18 -72, 12 -52, -4 -36
        C -22 -18, -28 -2, -24 12
        C -19 25, 2 28, 16 18
        C 28 9, 27 -9, 14 -16
        C 2 -22, -12 -14, -12 -2
        C -12 8, -3 13, 5 8
      " stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
      <!-- Filled terminal dot at bottom hook -->
      <circle cx="-11" cy="31" r="4.2" fill="#1e1d1a" stroke="none" />
    </g>
  `;
}

/**
 * Render Bass Clef (F Clef) aligned so the F3 bulb & two dots straddle Line 4 (baseLineY - 60).
 */
function renderBassClefSVG(x, baseLineY) {
  // Line 4 (F3) is at baseLineY - 60 = 130.
  const fLineY = baseLineY - 60;
  return `
    <g transform="translate(${x + 12}, ${fLineY})">
      <!-- Terminal bulb on Line 4 -->
      <circle cx="4" cy="0" r="7.5" fill="#1e1d1a" />
      <!-- Arching C-curve of the Bass Clef -->
      <path d="
        M 2 -3
        C 2 -16, 16 -22, 27 -16
        C 39 -9, 40 10, 29 27
        C 19 42, 4 51, -8 56
      " fill="none" stroke="#1e1d1a" stroke-width="5.2" stroke-linecap="round" />
      <!-- Two dots straddling Line 4 (in Space 4 at y=-10 and Space 3 at y=+10) -->
      <circle cx="48" cy="-10" r="4.2" fill="#1e1d1a" />
      <circle cx="48" cy="10" r="4.2" fill="#1e1d1a" />
    </g>
  `;
}

/**
 * Mark the current flashcard (single note, triad, or 7th chord) as completed and advance.
 */
function completeCurrentCard(sourceLabel) {
  const card = state.currentCard;
  if (!card || state.isTransitioning) return;

  const elapsedMs = Math.max(50, Math.round(performance.now() - state.cardStartTime));
  state.stats.totalPresses++;
  state.stats.correctPresses++;
  state.stats.responseTimesMs.push(elapsedMs);

  if (!state.hadErrorOnCurrentCard) {
    state.stats.streak++;
    if (state.stats.streak > state.stats.bestStreak) {
      state.stats.bestStreak = state.stats.streak;
    }
  }

  state.wrongGhostNotes = [];
  state.isTransitioning = true;

  clearPianoKeyHighlights();
  card.notes.forEach((n) => {
    highlightPianoKey(n.midi, 'correct', false);
  });
  renderFlashcard(true);
  updateStatsUI();

  const secondsStr = (elapsedMs / 1000).toFixed(2) + 's';
  const cardContainer = document.getElementById('flashcard-container');
  cardContainer.classList.remove('state-error');
  cardContainer.classList.add('state-success');

  if (card.type === 'chord') {
    setFeedbackBanner(
      'success',
      `Correct! ${card.displayName}`,
      `${card.notesDisplay} • ${secondsStr} (${sourceLabel})`
    );
  } else {
    setFeedbackBanner(
      'success',
      `Correct! ${card.displayName}`,
      `MIDI ${card.midi} • ${secondsStr} (${sourceLabel})`
    );
  }

  const transitionDelayMs = card.type === 'chord' ? 750 : 550;
  state.transitionTimer = setTimeout(() => {
    cardContainer.classList.remove('state-success');
    nextFlashcard();
  }, transitionDelayMs);
}

/**
 * Refresh piano key highlights to reflect currently held notes for an active chord card.
 */
function syncChordPianoHighlights(flashWrongMidi = null) {
  const card = state.currentCard;
  if (!card || card.type !== 'chord') return;

  clearPianoKeyHighlights();
  const activeHeld = getActiveHeldNotes();
  activeHeld.forEach((midi) => {
    if (card.midiSet.has(midi)) {
      highlightPianoKey(midi, 'held', false);
    } else {
      highlightPianoKey(midi, 'wrong', false);
    }
  });

  if (flashWrongMidi !== null && !activeHeld.has(flashWrongMidi)) {
    highlightPianoKey(flashWrongMidi, 'wrong', false);
    const keyEl = state.keyElementsByMidi.get(flashWrongMidi);
    if (keyEl) {
      setTimeout(() => {
        if (!state.isTransitioning && !getActiveHeldNotes().has(flashWrongMidi)) {
          keyEl.classList.remove('key-wrong', 'key-active');
        }
      }, 320);
    }
  }
}

/**
 * Format currently held notes belonging to the chord using the chord's own spelling.
 */
function formatHeldChordNotes(card, correctHeldMidis) {
  return card.notes
    .filter((n) => correctHeldMidis.includes(n.midi))
    .map((n) => n.displayName)
    .join(', ');
}

/**
 * Evaluate a pressed MIDI note (from Roland FP-30X or on-screen keyboard).
 */
function handleNotePressed(midiNote, sourceLabel = 'MIDI') {
  requestScreenWakeLock();
  const isOnScreen = sourceLabel === 'On-Screen Key';

  // Always keep physical MIDI held-note tracking accurate even during card transitions
  if (!isOnScreen) {
    state.heldMidiNotes.add(midiNote);
    state.staleHeldNotes.delete(midiNote);
  }

  if (!state.currentCard || state.isTransitioning) return;

  const card = state.currentCard;

  if (card.type === 'note') {
    const preferFlat = card.preferFlat;
    const pressedName = midiToNoteName(midiNote, preferFlat);

    if (midiNote === card.midi) {
      completeCurrentCard(sourceLabel);
    } else {
      // Wrong Key Pressed!
      state.stats.totalPresses++;
      state.hadErrorOnCurrentCard = true;
      state.stats.streak = 0;
      state.wrongGhostNotes = [midiToStaffPosition(midiNote, card.clef, preferFlat)];

      highlightPianoKey(midiNote, 'wrong');
      renderFlashcard(false);
      updateStatsUI();

      const directionHint = midiNote < card.midi ? 'Try a higher key ↑' : 'Try a lower key ↓';
      const cardContainer = document.getElementById('flashcard-container');
      cardContainer.classList.remove('state-success', 'state-error');
      void cardContainer.offsetWidth;
      cardContainer.classList.add('state-error');

      setFeedbackBanner(
        'error',
        `Incorrect — You pressed ${pressedName}`,
        `MIDI ${midiNote} • ${directionHint}`
      );
    }
    return;
  }

  // --- Broken Chord Evaluation (sequential left-to-right) ---
  if (state.brokenChords) {
    if (!isOnScreen && state.toggledScreenKeys.size > 0) {
      state.toggledScreenKeys.clear();
    }

    const expectedNote = card.notes[state.brokenStepIndex];
    if (!expectedNote) return;

    if (midiNote === expectedNote.midi) {
      state.brokenStepIndex++;
      state.wrongGhostNotes = [];
      const cardContainer = document.getElementById('flashcard-container');
      if (cardContainer) cardContainer.classList.remove('state-error');

      if (state.brokenStepIndex >= card.notes.length) {
        completeCurrentCard(sourceLabel);
        return;
      }

      syncBrokenChordPianoHighlights();
      renderFlashcard(false);

      const playedNames = card.notes
        .slice(0, state.brokenStepIndex)
        .map((n) => n.displayName)
        .join(', ');
      setFeedbackBanner(
        'waiting',
        `Play note ${state.brokenStepIndex + 1} of ${card.notes.length} (${state.brokenStepIndex}/${card.notes.length} played)`,
        `Played: ${playedNames}`
      );
    } else {
      recordBrokenChordWrongKey(midiNote, expectedNote);
    }
    return;
  }

  // --- Block Chord Evaluation (Triads & 7th Chords) ---
  if (isOnScreen) {
    if (state.toggledScreenKeys.has(midiNote)) {
      // Toggle an already-selected on-screen chord key back off
      state.toggledScreenKeys.delete(midiNote);
      evaluateActiveChordProgress(sourceLabel);
      return;
    }

    if (card.midiSet.has(midiNote)) {
      state.toggledScreenKeys.add(midiNote);
      evaluateActiveChordProgress(sourceLabel);
      return;
    }

    // Wrong on-screen key: flash error without leaving it stuck toggled on
    recordChordWrongKey(midiNote, true);
    return;
  }

  // Physical MIDI input on a chord card: clear any lingering on-screen toggles
  if (state.toggledScreenKeys.size > 0) {
    state.toggledScreenKeys.clear();
  }

  if (card.midiSet.has(midiNote)) {
    evaluateActiveChordProgress(sourceLabel);
  } else {
    recordChordWrongKey(midiNote, false);
  }
}

/**
 * Refresh piano key highlights for an in-progress broken chord card.
 */
function syncBrokenChordPianoHighlights(flashWrongMidi = null) {
  const card = state.currentCard;
  if (!card || card.type !== 'chord') return;

  clearPianoKeyHighlights();
  const playedMidis = new Set(
    card.notes.slice(0, state.brokenStepIndex).map((n) => n.midi)
  );
  playedMidis.forEach((midi) => {
    highlightPianoKey(midi, 'held', false);
  });

  if (flashWrongMidi !== null) {
    highlightPianoKey(flashWrongMidi, 'wrong', false);
    const keyEl = state.keyElementsByMidi.get(flashWrongMidi);
    if (keyEl) {
      setTimeout(() => {
        if (state.isTransitioning || !state.currentCard || state.currentCard !== card) return;
        keyEl.classList.remove('key-wrong', 'key-active');
        if (playedMidis.has(flashWrongMidi)) {
          keyEl.classList.add('key-held');
        }
      }, 320);
    }
  }
}

/**
 * Record a wrong or out-of-order key press during a broken chord card.
 */
function recordBrokenChordWrongKey(midiNote, expectedNote) {
  const card = state.currentCard;
  if (!card || card.type !== 'chord') return;

  const now = performance.now();
  if (now - state.lastWrongAttemptTime > 100) {
    state.stats.totalPresses++;
    state.lastWrongAttemptTime = now;
  }
  state.hadErrorOnCurrentCard = true;
  state.stats.streak = 0;

  state.wrongGhostNotes = [midiToStaffPosition(midiNote, card.clef, card.preferFlat)];
  syncBrokenChordPianoHighlights(midiNote);
  renderFlashcard(false);
  updateStatsUI();

  let hint;
  if (card.midiSet.has(midiNote)) {
    hint =
      midiNote < expectedNote.midi
        ? 'Play left to right — next note is higher ↑'
        : 'Play left to right — play the lower note first ↓';
  } else {
    hint = midiNote < expectedNote.midi ? 'Try a higher key ↑' : 'Try a lower key ↓';
  }

  const pressedName = midiToNoteName(midiNote, card.preferFlat);
  const cardContainer = document.getElementById('flashcard-container');
  cardContainer.classList.remove('state-success', 'state-error');
  void cardContainer.offsetWidth;
  cardContainer.classList.add('state-error');

  setFeedbackBanner(
    'error',
    `Incorrect — You pressed ${pressedName}`,
    `MIDI ${midiNote} • ${hint}`
  );
}

/**
 * Handle a MIDI Note Off (or velocity 0 Note On) event.
 */
function handleNoteReleased(midiNote) {
  state.heldMidiNotes.delete(midiNote);
  state.staleHeldNotes.delete(midiNote);

  const keyEl = state.keyElementsByMidi.get(midiNote);
  if (keyEl) keyEl.classList.remove('key-active');

  if (
    !state.currentCard ||
    state.isTransitioning ||
    state.currentCard.type !== 'chord' ||
    state.brokenChords
  ) {
    return;
  }

  const card = state.currentCard;
  const count = card.notes.length;
  const activeHeld = getActiveHeldNotes();
  const wrongHeld = Array.from(activeHeld).filter((m) => !card.midiSet.has(m));
  const correctHeld = Array.from(activeHeld).filter((m) => card.midiSet.has(m));

  // If the user brushed an extra wrong key and just lifted it while holding all exact target keys
  if (wrongHeld.length === 0 && correctHeld.length === count) {
    completeCurrentCard('Roland FP-30X');
    return;
  }

  syncChordPianoHighlights();
  renderFlashcard(false);

  // Preserve wrong ghost note & error banner on release so staccato mistakes stay readable;
  // otherwise refresh the live held-notes progress prompt.
  if (wrongHeld.length === 0 && state.wrongGhostNotes.length === 0) {
    if (correctHeld.length > 0) {
      setFeedbackBanner(
        'waiting',
        `Hold all ${count} chord notes (${correctHeld.length}/${count} held)`,
        `Holding: ${formatHeldChordNotes(card, correctHeld)}`
      );
    } else {
      const prompt = getWaitingPromptForCard(card);
      setFeedbackBanner('waiting', prompt.main, prompt.detail);
    }
  }
}

/**
 * Evaluate currently active held keys against the target chord card.
 */
function evaluateActiveChordProgress(sourceLabel) {
  const card = state.currentCard;
  if (!card || card.type !== 'chord' || state.isTransitioning) return;

  const count = card.notes.length;
  const activeHeld = getActiveHeldNotes();
  const wrongHeld = Array.from(activeHeld).filter((m) => !card.midiSet.has(m));
  const correctHeld = Array.from(activeHeld).filter((m) => card.midiSet.has(m));

  if (wrongHeld.length === 0 && correctHeld.length === count) {
    completeCurrentCard(sourceLabel);
    return;
  }

  if (wrongHeld.length === 0) {
    // User is cleanly holding valid chord tones (or toggled one off) — clear stale error visuals
    state.wrongGhostNotes = [];
    const cardContainer = document.getElementById('flashcard-container');
    if (cardContainer) cardContainer.classList.remove('state-error');

    syncChordPianoHighlights();
    renderFlashcard(false);

    if (correctHeld.length > 0) {
      setFeedbackBanner(
        'waiting',
        `Hold all ${count} chord notes (${correctHeld.length}/${count} held)`,
        `Holding: ${formatHeldChordNotes(card, correctHeld)}`
      );
    } else {
      const prompt = getWaitingPromptForCard(card);
      setFeedbackBanner('waiting', prompt.main, prompt.detail);
    }
  } else {
    syncChordPianoHighlights();
    renderFlashcard(false);
  }
}

/**
 * Record a wrong key pressed during a chord card, debouncing simultaneous wrong-chord strikes.
 */
function recordChordWrongKey(midiNote, isOnScreen) {
  const card = state.currentCard;
  if (!card || card.type !== 'chord') return;

  const now = performance.now();
  if (now - state.lastWrongAttemptTime > 150) {
    state.stats.totalPresses++;
    state.lastWrongAttemptTime = now;
  }
  state.hadErrorOnCurrentCard = true;
  state.stats.streak = 0;

  // Build ghost note list from all currently held wrong MIDI keys (or this single key for on-screen)
  const wrongMidis = isOnScreen
    ? [midiNote]
    : Array.from(getActiveHeldNotes())
        .filter((m) => !card.midiSet.has(m))
        .sort((a, b) => a - b);

  if (!wrongMidis.includes(midiNote)) {
    wrongMidis.push(midiNote);
    wrongMidis.sort((a, b) => a - b);
  }

  state.wrongGhostNotes = wrongMidis.map((m) =>
    midiToStaffPosition(m, card.clef, card.preferFlat)
  );

  syncChordPianoHighlights(isOnScreen ? midiNote : null);
  renderFlashcard(false);
  updateStatsUI();

  const lowTarget = card.notes[0].midi;
  const highTarget = card.notes[card.notes.length - 1].midi;
  let hint = `Hold all ${card.notes.length} exact chord keys`;
  if (wrongMidis.every((m) => m < lowTarget)) {
    hint = 'Try higher keys ↑';
  } else if (wrongMidis.every((m) => m > highTarget)) {
    hint = 'Try lower keys ↓';
  }

  const wrongNames = state.wrongGhostNotes.map((g) => g.displayName).join(', ');
  const cardContainer = document.getElementById('flashcard-container');
  cardContainer.classList.remove('state-success', 'state-error');
  void cardContainer.offsetWidth;
  cardContainer.classList.add('state-error');

  setFeedbackBanner(
    'error',
    `Incorrect — You pressed ${wrongNames}`,
    hint
  );
}

/**
 * Update the feedback banner text and state class.
 */
function setFeedbackBanner(type, mainText, detailText) {
  const banner = document.getElementById('feedback-banner');
  const mainEl = document.getElementById('feedback-main-text');
  const detailEl = document.getElementById('feedback-detail-text');

  banner.className = `feedback-banner feedback-${type}`;
  mainEl.textContent = mainText;
  detailEl.textContent = detailText;
}

/**
 * Update Session Statistics UI counters.
 */
function updateStatsUI() {
  const { streak, bestStreak, correctPresses, totalPresses, responseTimesMs } = state.stats;

  document.getElementById('stat-streak').textContent = String(streak);
  document.getElementById('stat-best-streak').textContent = `Best: ${bestStreak}`;

  if (totalPresses === 0) {
    document.getElementById('stat-accuracy').textContent = '—';
    document.getElementById('stat-attempts').textContent = '0/0';
  } else {
    const pct = Math.round((correctPresses / totalPresses) * 100);
    document.getElementById('stat-accuracy').textContent = `${pct}%`;
    document.getElementById('stat-attempts').textContent = `${correctPresses}/${totalPresses}`;
  }

  if (responseTimesMs.length === 0) {
    document.getElementById('stat-avg-time').textContent = '—';
    document.getElementById('stat-last-time').textContent = 'Last: —';
  } else {
    const sum = responseTimesMs.reduce((a, b) => a + b, 0);
    const avgSec = (sum / responseTimesMs.length / 1000).toFixed(2);
    const lastSec = (responseTimesMs[responseTimesMs.length - 1] / 1000).toFixed(2);
    document.getElementById('stat-avg-time').textContent = `${avgSec}s`;
    document.getElementById('stat-last-time').textContent = `Last: ${lastSec}s`;
  }
}

function resetStats() {
  state.stats.streak = 0;
  state.stats.bestStreak = 0;
  state.stats.correctPresses = 0;
  state.stats.totalPresses = 0;
  state.stats.responseTimesMs = [];
  updateStatsUI();
}

/**
 * Build the 88-key interactive piano visualizer (A0 = MIDI 21 to C8 = MIDI 108).
 */
function buildPianoKeyboard() {
  const container = document.getElementById('piano-keyboard');
  if (!container) return;
  container.innerHTML = '';
  state.keyElementsByMidi.clear();
  state.whiteKeyElements = [];
  state.highlightedKeys.clear();
  state.lastRangeKey = '';

  const blackSemitones = new Set([1, 3, 6, 8, 10]);
  const whiteKeys = [];

  // First pass: create all 52 white keys
  for (let midi = 21; midi <= 108; midi++) {
    const semitone = midi % 12;
    if (!blackSemitones.has(semitone)) {
      const keyEl = document.createElement('div');
      keyEl.className = 'white-key';
      if (midi === 60) keyEl.classList.add('middle-c');
      keyEl.dataset.midi = String(midi);
      keyEl.title = `${midiToNoteName(midi)} (MIDI ${midi})`;

      // Label all 'C' keys (C1..C8) and A0 landmark for easy orientation
      if (semitone === 0 || midi === 21) {
        const label = document.createElement('span');
        label.className = 'key-label';
        label.textContent = midiToNoteName(midi);
        keyEl.appendChild(label);
      }

      keyEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        handleNotePressed(midi, 'On-Screen Key');
      });

      container.appendChild(keyEl);
      whiteKeys.push({ midi, element: keyEl });
      state.keyElementsByMidi.set(midi, keyEl);
      state.whiteKeyElements.push({ midi, element: keyEl });
    }
  }

  // Second pass: position the 36 black keys accurately between adjacent white keys
  const totalWhite = whiteKeys.length; // 52 white keys
  const blackKeyWidthPct = (100 / totalWhite) * 0.64;

  let whiteIndex = 0;
  for (let midi = 21; midi <= 108; midi++) {
    const semitone = midi % 12;
    if (!blackSemitones.has(semitone)) {
      whiteIndex++;
    } else {
      const blackEl = document.createElement('div');
      blackEl.className = 'black-key';
      blackEl.dataset.midi = String(midi);
      blackEl.title = `${midiToNoteName(midi)} / ${midiToNoteName(midi, true)} (MIDI ${midi})`;

      const leftPct = (whiteIndex / totalWhite) * 100 - blackKeyWidthPct / 2;
      blackEl.style.left = `${leftPct}%`;
      blackEl.style.width = `${blackKeyWidthPct}%`;

      blackEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        handleNotePressed(midi, 'On-Screen Key');
      });

      container.appendChild(blackEl);
      state.keyElementsByMidi.set(midi, blackEl);
    }
  }
}

function highlightPianoKey(midi, status, clearExisting = true) {
  const keyEl = state.keyElementsByMidi.get(midi);
  if (!keyEl) return;

  if (status === 'correct') {
    if (clearExisting) clearPianoKeyHighlights();
    keyEl.classList.remove('key-held', 'key-wrong');
    keyEl.classList.add('key-correct', 'key-active');
    state.highlightedKeys.add(keyEl);
  } else if (status === 'held') {
    keyEl.classList.remove('key-wrong', 'key-correct');
    keyEl.classList.add('key-held', 'key-active');
    state.highlightedKeys.add(keyEl);
  } else if (status === 'wrong') {
    keyEl.classList.remove('key-held', 'key-correct');
    keyEl.classList.add('key-wrong', 'key-active');
    state.highlightedKeys.add(keyEl);
    setTimeout(() => {
      keyEl.classList.remove('key-active');
    }, 220);
  }
}

function clearPianoKeyHighlights() {
  if (state.highlightedKeys.size === 0) return;
  state.highlightedKeys.forEach((el) => {
    el.classList.remove('key-correct', 'key-held', 'key-wrong', 'key-active');
  });
  state.highlightedKeys.clear();
}

function updatePianoRangeIndicators(force = false) {
  if (!state.currentCard) return;

  const rangeKey = `${state.currentCard.clef}:${state.ledgerLines}`;
  if (!force && state.lastRangeKey === rangeKey) {
    return;
  }
  state.lastRangeKey = rangeKey;

  const { minMidi, maxMidi } = getClefStepBounds(
    state.currentCard.clef,
    state.ledgerLines
  );

  const inRangeEls = [];
  for (let i = 0; i < state.whiteKeyElements.length; i++) {
    const { midi, element } = state.whiteKeyElements[i];
    if (midi >= minMidi && midi <= maxMidi) {
      element.classList.add('key-in-range');
      inRangeEls.push(element);
    } else {
      element.classList.remove('key-in-range');
    }
  }

  // Defer horizontal scroll calculation to requestAnimationFrame to avoid forced synchronous reflow
  const wrapper = document.getElementById('piano-scroll-wrapper');
  const pianoSection = document.getElementById('piano-section');
  if (
    wrapper &&
    inRangeEls.length > 0 &&
    (!pianoSection || !pianoSection.classList.contains('piano-collapsed'))
  ) {
    requestAnimationFrame(() => {
      if (wrapper.scrollWidth > wrapper.clientWidth) {
        const firstEl = inRangeEls[0];
        const lastEl = inRangeEls[inRangeEls.length - 1];
        const rangeCenter =
          (firstEl.offsetLeft + lastEl.offsetLeft + lastEl.offsetWidth) / 2;
        const targetScroll = Math.max(0, rangeCenter - wrapper.clientWidth / 2);
        wrapper.scrollLeft = targetScroll;
      }
    });
  }
}

/**
 * Web MIDI API Integration for Roland FP-30X (USB MIDI & macOS Audio MIDI Setup)
 */
async function initWebMIDI() {
  const badge = document.getElementById('midi-status-badge');
  const statusText = document.getElementById('midi-status-text');
  const selectEl = document.getElementById('midi-device-select');

  if (!navigator.requestMIDIAccess) {
    badge.dataset.status = 'error';
    statusText.textContent = 'Web MIDI API not supported in this browser (use Chrome or Edge)';
    return;
  }

  try {
    const access = await navigator.requestMIDIAccess({ sysex: false });
    state.midiAccess = access;

    access.onstatechange = () => {
      // Do not overwrite active direct Web Bluetooth MIDI session
      if (state.bleDevice && state.bleDevice.gatt && state.bleDevice.gatt.connected) {
        return;
      }
      refreshMIDIInputs();
    };

    refreshMIDIInputs();
  } catch (err) {
    badge.dataset.status = 'error';
    statusText.textContent = 'Tap "Pair Bluetooth MIDI" to connect your Roland FP-30X';
    selectEl.innerHTML = '<option value="none">Use Pair Bluetooth MIDI</option>';
  }
}

function refreshMIDIInputs() {
  if (state.bleDevice && state.bleDevice.gatt && state.bleDevice.gatt.connected) {
    return;
  }

  const access = state.midiAccess;
  if (!access) return;

  const badge = document.getElementById('midi-status-badge');
  const statusText = document.getElementById('midi-status-text');
  const selectEl = document.getElementById('midi-device-select');

  const inputs = Array.from(access.inputs.values());
  state.activeInputs = inputs;

  inputs.forEach((input) => {
    input.onmidimessage = (event) => onMIDIMessage(event, input);
  });

  selectEl.innerHTML = '';
  if (inputs.length === 0) {
    badge.dataset.status = 'disconnected';
    statusText.textContent = 'Waiting for Roland FP-30X (USB or Pair Bluetooth MIDI)';
    const opt = document.createElement('option');
    opt.value = 'none';
    opt.textContent = 'No MIDI devices detected';
    selectEl.appendChild(opt);
    return;
  }

  const allOpt = document.createElement('option');
  allOpt.value = 'all';
  allOpt.textContent = `All MIDI Inputs (${inputs.length})`;
  selectEl.appendChild(allOpt);

  let rolandId = null;
  inputs.forEach((input) => {
    const opt = document.createElement('option');
    opt.value = input.id;
    opt.textContent = input.name || `MIDI Input (${input.id})`;
    selectEl.appendChild(opt);

    if (/roland|fp-?30/i.test(input.name || '')) {
      rolandId = input.id;
    }
  });

  if (rolandId && (state.selectedInputId === 'all' || !inputs.some((i) => i.id === state.selectedInputId))) {
    state.selectedInputId = rolandId;
  } else if (!inputs.some((i) => i.id === state.selectedInputId)) {
    state.selectedInputId = 'all';
  }

  selectEl.value = state.selectedInputId;

  const chosenInput = inputs.find((i) => i.id === state.selectedInputId) || inputs[0];
  badge.dataset.status = 'connected';
  statusText.textContent = `Connected: ${chosenInput.name || 'MIDI Keyboard'}`;
}

function pulseMidiDot() {
  const dot = document.getElementById('midi-dot');
  if (!dot) return;
  dot.classList.add('pulse-active');
  if (state.dotPulseTimer) {
    clearTimeout(state.dotPulseTimer);
  }
  state.dotPulseTimer = setTimeout(() => {
    dot.classList.remove('pulse-active');
    state.dotPulseTimer = null;
  }, 120);
}

function onMIDIMessage(event, inputPort) {
  if (state.selectedInputId !== 'all' && inputPort.id !== state.selectedInputId) {
    return;
  }

  const data = event.data;
  if (!data || data.length < 2) return;

  // Fast-path ignore System Common & System Real-Time (0xF0..0xFF), e.g. Active Sensing (0xFE)
  const status = data[0];
  if (status >= 0xf0) return;

  const command = status & 0xf0;
  // Only process Note On (0x90) and Note Off (0x80); ignore Control Change (0xB0) pedal/knob floods
  if (command !== 0x90 && command !== 0x80) return;

  const note = data[1];
  const velocity = data.length > 2 ? data[2] : 0;

  if (command === 0x90 && velocity > 0) {
    pulseMidiDot();
    handleNotePressed(note, inputPort.name || 'Roland FP-30X');
  } else {
    handleNoteReleased(note);
  }
}

/**
 * Direct Web Bluetooth LE MIDI connection (bypasses macOS System Settings > Bluetooth
 * which only shows Bluetooth Audio, and connects directly to BLE MIDI service).
 */
const BLE_MIDI_SERVICE_UUID = '03b80e5a-ede8-4b33-a751-6ce34ec4c700';
const BLE_MIDI_CHAR_UUID = '7772e5db-3868-4112-a1a9-f2669d106bf3';

function withTimeout(promise, ms, label) {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${(ms / 1000).toFixed(1)}s`));
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function cleanupExistingBLEConnection() {
  if (state.bleCharacteristic && state.bleValueHandler) {
    try {
      state.bleCharacteristic.removeEventListener(
        'characteristicvaluechanged',
        state.bleValueHandler
      );
    } catch (_) {}
  }
  state.bleCharacteristic = null;
  state.bleValueHandler = null;

  if (state.bleDevice && state.bleDevice.gatt && state.bleDevice.gatt.connected) {
    try {
      state.bleDevice.gatt.disconnect();
    } catch (_) {}
  }
  state.bleDevice = null;
}

async function connectBluetoothMIDI() {
  if (state.isConnectingBLE) return;

  const badge = document.getElementById('midi-status-badge');
  const statusText = document.getElementById('midi-status-text');
  const selectEl = document.getElementById('midi-device-select');
  const bleBtn = document.getElementById('btn-ble-midi');

  if (!navigator.bluetooth) {
    badge.dataset.status = 'error';
    statusText.textContent = 'Web Bluetooth not available in this browser (use Chrome or Edge)';
    return;
  }

  state.isConnectingBLE = true;
  if (bleBtn) bleBtn.disabled = true;

  try {
    cleanupExistingBLEConnection();

    statusText.textContent = 'Select FP-30X MIDI in browser popup…';
    const device = await navigator.bluetooth.requestDevice({
      filters: [
        { services: [BLE_MIDI_SERVICE_UUID] },
        { namePrefix: 'FP-' },
        { namePrefix: 'Roland' }
      ],
      optionalServices: [BLE_MIDI_SERVICE_UUID]
    });

    state.bleDevice = device;

    // Connect GATT and discover BLE MIDI characteristic with per-attempt timeouts
    // so a stalled Android GATT service discovery never hangs for 20-30s.
    let characteristic = null;
    let lastErr = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        if (attempt > 1) {
          statusText.textContent = `Retrying connection (${attempt}/3)…`;
          try {
            if (device.gatt && device.gatt.connected) {
              device.gatt.disconnect();
            }
          } catch (_) {}
          await new Promise((r) => setTimeout(r, 350));
        } else {
          statusText.textContent = `Connecting to ${device.name || 'FP-30X MIDI'}…`;
          // Brief pause for Android Bluetooth chooser overlay to finish closing
          await new Promise((r) => setTimeout(r, 180));
        }

        const server = await withTimeout(
          device.gatt.connect(),
          5000,
          'GATT connect'
        );
        statusText.textContent = 'Discovering MIDI service…';
        const service = await withTimeout(
          server.getPrimaryService(BLE_MIDI_SERVICE_UUID),
          5000,
          'MIDI service discovery'
        );
        characteristic = await withTimeout(
          service.getCharacteristic(BLE_MIDI_CHAR_UUID),
          4000,
          'MIDI characteristic lookup'
        );
        break;
      } catch (e) {
        lastErr = e;
      }
    }

    if (!characteristic) {
      throw lastErr || new Error('GATT connection failed');
    }

    statusText.textContent = 'Starting MIDI notifications…';
    const blePort = {
      id: `ble-${device.id || 'fp30x'}`,
      name: `${device.name || 'Roland FP-30X'} (BLE MIDI)`
    };

    const valueHandler = (event) => {
      const dv = event.target.value;
      if (!dv || dv.byteLength < 3) return;
      const bytes = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
      parseBLEMIDIPacket(bytes, blePort);
    };

    state.bleCharacteristic = characteristic;
    state.bleValueHandler = valueHandler;
    characteristic.addEventListener('characteristicvaluechanged', valueHandler);
    await withTimeout(
      characteristic.startNotifications(),
      5000,
      'MIDI notifications'
    );

    device.addEventListener('gattserverdisconnected', () => {
      if (state.bleDevice === device) {
        badge.dataset.status = 'disconnected';
        statusText.textContent = 'Bluetooth MIDI disconnected — tap Pair Bluetooth MIDI to reconnect';
      }
    });

    // Update UI dropdown and status
    state.selectedInputId = 'all';
    badge.dataset.status = 'connected';
    statusText.textContent = `Connected: ${blePort.name}`;

    const opt = document.createElement('option');
    opt.value = 'all';
    opt.textContent = blePort.name;
    selectEl.innerHTML = '';
    selectEl.appendChild(opt);
    selectEl.value = 'all';
  } catch (err) {
    if (err && err.name === 'NotFoundError') {
      // User cancelled the chooser dialog
      if (!state.bleDevice) {
        badge.dataset.status = 'disconnected';
        statusText.textContent = 'Tap "Pair Bluetooth MIDI" to connect your Roland FP-30X';
      }
      return;
    }
    badge.dataset.status = 'error';
    statusText.textContent = `Bluetooth MIDI error: ${err.message || err}`;
  } finally {
    state.isConnectingBLE = false;
    if (bleBtn) bleBtn.disabled = false;
    // Acquire Screen Wake Lock after BLE connection settles
    setTimeout(() => requestScreenWakeLock(), 400);
  }
}

/**
 * Parse a standard BLE MIDI packet (Header byte + [Timestamp, Status, Data1, Data2]...).
 * Ignores Active Sensing (0xFE), Timing Clock (0xF8), SysEx (0xF0..0xF7), and Control Changes (0xB0).
 */
function parseBLEMIDIPacket(bytes, blePort) {
  const len = bytes.length;
  if (len < 3) return;

  // Fast-path skip for single-message Active Sensing / Real-Time heartbeat packets
  // (e.g. [Header, Timestamp, 0xFE] which Roland FP-30X sends every 250ms)
  if (len === 3 && bytes[2] >= 0xf0) return;

  let currentStatus = 0;
  let i = 1; // Skip byte 0 (BLE MIDI header byte)

  while (i < len) {
    const b = bytes[i];

    if (b >= 0x80) {
      // High-bit byte: either a Timestamp byte or a Status byte
      if (i + 1 < len && bytes[i + 1] >= 0x80) {
        const statusCandidate = bytes[i + 1];
        // System Real-Time (0xF8..0xFF) does not affect running status
        if (statusCandidate >= 0xf8) {
          i += 2;
          continue;
        }
        currentStatus = statusCandidate;
        i += 2;
      } else {
        // Timestamp byte preceding running-status data bytes (or trailing byte)
        i += 1;
      }
      continue;
    }

    // Data byte (< 0x80)
    const cmd = currentStatus & 0xf0;
    if (cmd === 0x90 || cmd === 0x80) {
      if (i + 1 < len && bytes[i + 1] < 0x80) {
        onMIDIMessage({ data: [currentStatus, b, bytes[i + 1]] }, blePort);
        i += 2;
      } else {
        i += 1;
      }
    } else if (cmd === 0xb0 || cmd === 0xe0 || cmd === 0xa0 || currentStatus === 0xf2) {
      // 2-data-byte non-note message (Control Change, Pitch Bend, Poly Aftertouch, Song Position)
      i += i + 1 < len && bytes[i + 1] < 0x80 ? 2 : 1;
    } else {
      // 1-data-byte message (0xC0, 0xD0) or SysEx (0xF0) data payload
      i += 1;
    }
  }
}

/**
 * Screen Wake Lock API: prevents phone/tablet/laptop screen from dimming or
 * turning off while practicing on the MIDI piano (since MIDI messages do not
 * count as OS touch/keyboard activity).
 */
async function requestScreenWakeLock() {
  // Never compete with an active Web Bluetooth chooser or GATT connection handshake
  if (state.isConnectingBLE || state.wakeLockPending) {
    return;
  }
  if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') {
    return;
  }
  if (state.wakeLockSentinel && !state.wakeLockSentinel.released) {
    return;
  }

  state.wakeLockPending = true;
  try {
    const sentinel = await navigator.wakeLock.request('screen');
    state.wakeLockSentinel = sentinel;
    sentinel.addEventListener('release', () => {
      if (state.wakeLockSentinel === sentinel) {
        state.wakeLockSentinel = null;
      }
    });
  } catch (_) {
    // Ignore if blocked by battery saver or awaiting initial user gesture
  } finally {
    state.wakeLockPending = false;
  }
}

function initScreenWakeLock() {
  requestScreenWakeLock();

  // Re-acquire when tab returns to foreground (unless BLE chooser is currently active)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !state.isConnectingBLE) {
      setTimeout(() => requestScreenWakeLock(), 300);
    }
  });

  // Ensure wake lock on general UI interactions, excluding the BLE pairing button
  // so tapping "Pair Bluetooth MIDI" never fires concurrent browser-process IPC.
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target && e.target.closest && e.target.closest('#btn-ble-midi')) {
        return;
      }
      requestScreenWakeLock();
    },
    { passive: true }
  );
}

/**
 * Wire up UI event listeners on DOMContentLoaded.
 */
document.addEventListener('DOMContentLoaded', () => {
  initScreenWakeLock();
  buildPianoKeyboard();
  updateStatsUI();

  // Clef checklist ('treble', 'bass')
  const clefCheckboxes = Array.from(document.querySelectorAll('input[data-clef-item]'));
  const syncClefChecklistUI = () => {
    clefCheckboxes.forEach((cb) => {
      const clef = cb.dataset.clefItem;
      const checked = state.enabledClefs.has(clef);
      cb.checked = checked;
      const chip = cb.closest('.mode-chip');
      if (chip) {
        chip.classList.toggle('is-checked', checked);
      }
    });
  };

  if (clefCheckboxes.length > 0) {
    const initialClefs = clefCheckboxes
      .filter((cb) => cb.checked)
      .map((cb) => cb.dataset.clefItem);
    if (initialClefs.length > 0) {
      state.enabledClefs = new Set(initialClefs);
    }
    syncClefChecklistUI();

    clefCheckboxes.forEach((cb) => {
      cb.addEventListener('change', () => {
        const clef = cb.dataset.clefItem;
        if (cb.checked) {
          state.enabledClefs.add(clef);
        } else {
          // Keep at least one clef checked at all times
          if (state.enabledClefs.size <= 1 && state.enabledClefs.has(clef)) {
            cb.checked = true;
            return;
          }
          state.enabledClefs.delete(clef);
        }
        syncClefChecklistUI();
        nextFlashcard(true);
      });
    });
  }

  // Practice checklist ('notes', 'major', 'minor', 'seventh', 'maj7', 'min7', 'dim', 'aug')
  const inversionsLabel = document.getElementById('inversions-toggle-label');
  const brokenChordsLabel = document.getElementById('broken-chords-toggle-label');
  const modeCheckboxes = Array.from(document.querySelectorAll('input[data-mode-item]'));

  const syncChordOptionsVisibility = () => {
    const hasAnyChordMode = CHORD_MODE_KEYS.some((k) => state.enabledModes.has(k));
    if (inversionsLabel) {
      inversionsLabel.classList.toggle('is-hidden', !hasAnyChordMode);
    }
    if (brokenChordsLabel) {
      brokenChordsLabel.classList.toggle('is-hidden', !hasAnyChordMode);
    }
  };

  const syncModeChecklistUI = () => {
    modeCheckboxes.forEach((cb) => {
      const item = cb.dataset.modeItem;
      const checked = state.enabledModes.has(item);
      cb.checked = checked;
      const chip = cb.closest('.mode-chip');
      if (chip) {
        chip.classList.toggle('is-checked', checked);
      }
    });
    syncChordOptionsVisibility();
  };

  if (modeCheckboxes.length > 0) {
    const initialChecked = modeCheckboxes
      .filter((cb) => cb.checked)
      .map((cb) => cb.dataset.modeItem);
    if (initialChecked.length > 0) {
      state.enabledModes = new Set(initialChecked);
    }
    syncModeChecklistUI();

    modeCheckboxes.forEach((cb) => {
      cb.addEventListener('change', () => {
        const item = cb.dataset.modeItem;
        if (cb.checked) {
          state.enabledModes.add(item);
        } else {
          // Keep at least one practice item checked at all times
          if (state.enabledModes.size <= 1 && state.enabledModes.has(item)) {
            cb.checked = true;
            return;
          }
          state.enabledModes.delete(item);
        }
        syncModeChecklistUI();
        nextFlashcard(true);
      });
    });
  } else {
    syncChordOptionsVisibility();
  }

  // Ledger lines dropdown ('0' .. '4')
  const ledgerSelect = document.getElementById('select-ledger-lines');
  if (ledgerSelect) {
    state.ledgerLines = Number(ledgerSelect.value) || 0;
    ledgerSelect.addEventListener('change', (e) => {
      state.ledgerLines = Number(e.target.value) || 0;
      nextFlashcard();
    });
  }

  // Include Sharps & Flats checkbox
  const accidentalsCheckbox = document.getElementById('toggle-accidentals');
  accidentalsCheckbox.addEventListener('change', (e) => {
    state.includeAccidentals = e.target.checked;
    nextFlashcard();
  });

  // Include Chord Inversions checkbox (1st, 2nd & 3rd inversions; default ON)
  const inversionsCheckbox = document.getElementById('toggle-inversions');
  if (inversionsCheckbox) {
    state.includeInversions = inversionsCheckbox.checked;
    inversionsCheckbox.addEventListener('change', (e) => {
      state.includeInversions = e.target.checked;
      nextFlashcard();
    });
  }

  // Broken Chords checkbox (unchecked = block chords, checked = arpeggiated left-to-right)
  const brokenChordsCheckbox = document.getElementById('toggle-broken-chords');
  if (brokenChordsCheckbox) {
    state.brokenChords = brokenChordsCheckbox.checked;
    brokenChordsCheckbox.addEventListener('change', (e) => {
      state.brokenChords = e.target.checked;
      if (state.currentCard && state.currentCard.type === 'chord' && !state.isTransitioning) {
        state.brokenStepIndex = 0;
        state.wrongGhostNotes = [];
        state.toggledScreenKeys.clear();
        state.staleHeldNotes = new Set(state.heldMidiNotes);
        const cardContainer = document.getElementById('flashcard-container');
        if (cardContainer) cardContainer.classList.remove('state-error', 'state-success');
        clearPianoKeyHighlights();
        syncPianoSubtitle();
        renderFlashcard(false);
        const prompt = getWaitingPromptForCard(state.currentCard);
        setFeedbackBanner('waiting', prompt.main, prompt.detail);
      }
    });
  }

  // MIDI device selector dropdown
  const midiSelect = document.getElementById('midi-device-select');
  midiSelect.addEventListener('change', (e) => {
    state.selectedInputId = e.target.value;
    refreshMIDIInputs();
  });

  // Direct Web Bluetooth MIDI pairing button
  const bleBtn = document.getElementById('btn-ble-midi');
  if (bleBtn) {
    bleBtn.addEventListener('click', () => {
      connectBluetoothMIDI();
    });
  }

  // Rescan / Connect MIDI button
  document.getElementById('btn-rescan-midi').addEventListener('click', () => {
    initWebMIDI();
  });

  // Download self-contained HTML file for offline/laptop use
  const downloadBtn = document.getElementById('btn-download-html');
  if (downloadBtn) {
    downloadBtn.addEventListener('click', async () => {
      let htmlContent = '';
      try {
        const resp = await fetch('roland-fp30x-standalone.html');
        if (resp.ok) {
          htmlContent = await resp.text();
        }
      } catch (_) {
        // Ignore fetch error if running inside a standalone file or sandbox
      }
      if (!htmlContent) {
        htmlContent = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
      }
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'roland-fp30x-flashcards.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    });
  }

  // Skip Note & Reset Stats buttons (Skip also clears any stuck held MIDI notes)
  document.getElementById('btn-skip-note').addEventListener('click', () => {
    nextFlashcard(true);
  });

  document.getElementById('btn-reset-stats').addEventListener('click', () => {
    resetStats();
  });

  // Toggle 88-Key Piano Monitor visibility
  const togglePianoBtn = document.getElementById('btn-toggle-piano');
  const pianoSection = document.getElementById('piano-section');
  if (togglePianoBtn && pianoSection) {
    // On short landscape phone screens (e.g. Pixel 9 landscape 915x412), collapse
    // the 88-key monitor initially so the entire flashcard trainer fits without scrolling.
    if (window.innerHeight <= 540 && window.innerWidth > window.innerHeight) {
      pianoSection.classList.add('piano-collapsed');
      togglePianoBtn.textContent = 'Show Keys';
      togglePianoBtn.setAttribute('aria-expanded', 'false');
    }

    togglePianoBtn.addEventListener('click', () => {
      const collapsed = pianoSection.classList.toggle('piano-collapsed');
      togglePianoBtn.textContent = collapsed ? 'Show Keys' : 'Hide Keys';
      togglePianoBtn.setAttribute('aria-expanded', String(!collapsed));
      if (!collapsed) {
        updatePianoRangeIndicators(true);
      }
    });
  }

  window.addEventListener('resize', () => {
    updatePianoRangeIndicators(true);
  });

  // Start first flashcard
  nextFlashcard();

  // On Android, skip auto-initializing navigator.requestMIDIAccess() on load because
  // Android's native MidiManager contends with Web Bluetooth GATT connections and
  // causes a permission error banner; desktop browsers still auto-init Web MIDI.
  const isAndroid = /android/i.test(navigator.userAgent || '');
  if (isAndroid) {
    const badge = document.getElementById('midi-status-badge');
    const statusText = document.getElementById('midi-status-text');
    if (badge) badge.dataset.status = 'disconnected';
    if (statusText) {
      statusText.textContent = 'Tap "Pair Bluetooth MIDI" to connect your Roland FP-30X';
    }
  } else {
    initWebMIDI();
  }
});
