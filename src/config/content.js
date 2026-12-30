// ─────────────────────────────────────────────────────────────
//  EDIT EVERYTHING HERE
//  All birthday messages, labels and book pages live in this file.
// ─────────────────────────────────────────────────────────────

export const sisterName = 'Sister';

export const assets = {
  background: '/assets/1.jpg',
  envelope: '/assets/2.jpg',
  book: '/assets/3.jpg',
  camera: '/assets/4.jpg',
  frame: '/assets/5.jpg',
};

export const phases = [
  { id: 'envelope', label: 'The letter' },
  { id: 'book', label: 'The memory book' },
  { id: 'camera', label: 'The camera' },
  { id: 'cake', label: 'The surprise' },
];

// ── Phase 1 · Envelope ───────────────────────────────────────
export const envelope = {
  prompt: 'Tap to open',
  nextLabel: 'Next',
  nextHint: 'A little something, made only for you.',
  card: {
    eyebrow: 'For my sister  ·  with love',
    title: 'Happy Birthday,',
    name: sisterName, // Her name or nickname
    message: [
      'Another year of you — another year of light, laughter, and late-night talks.',
      'I hope this one is as gentle and beautiful as your heart.',
    ],
    closing: 'With all my love,',
    signature: 'Your sibling',
  },
};

// ── Phase 2 · Memory book ────────────────────────────────────
// Add or remove spreads freely. Each spread has a left and a right page.
// Page fields you can use: kicker, title, body (array), list (array),
// quote, photoSlot ({ label, caption }), signoff, footer.
// Write {name} anywhere to insert sisterName.
export const book = {
  hint: 'Turn the pages',
  prevLabel: 'Prev',
  nextPageLabel: 'Next Page',
  nextLabel: 'Next',
  spreads: [
    {
      id: 'once-upon',
      left: {
        kicker: 'Chapter one',
        title: 'Once upon a sister',
        body: [
          'Before I knew the world, I knew you.',
          'You were my first friend, my first laugh, and my first hero.',
        ],
        footer: 'the day our story began',
      },
      right: {
        kicker: 'A little secret',
        title: 'You are my favorite',
        body: [
          'Not just today. Not just on your birthday.',
          'Every single day, in every ordinary way.',
        ],
        signoff: '— always, your sibling',
      },
    },
    {
      id: 'little-things',
      left: {
        kicker: 'Keep this one',
        photoSlot: { label: 'a memory', caption: 'us, being us' },
      },
      right: {
        kicker: 'Little things',
        title: 'I remember…',
        list: [
          'The sound of your laugh from the next room.',
          'Late-night talks that solved the whole world.',
          'The way you make ordinary days feel like a celebration.',
        ],
        footer: 'and a thousand more',
      },
    },
    {
      id: 'about-you',
      left: {
        kicker: 'A few reasons',
        title: 'Things I love about you',
        list: [
          'Your kindness, even when no one is watching.',
          'Your courage to begin again.',
          'Your terrible jokes — please never stop.',
          'The way you always show up for the people you love.',
        ],
      },
      right: {
        kicker: 'A snapshot',
        photoSlot: { label: 'a favorite day', caption: 'golden hour, golden you' },
      },
    },
    {
      id: 'wish-for-you',
      left: {
        kicker: 'For your new year',
        title: 'My wish for you',
        body: [
          'Slow mornings. Full laughter. Brave little dreams that come true.',
          'May this year be kind to you — and may you be a little kinder to yourself.',
        ],
        signoff: '— with all my heart',
      },
      right: {
        kicker: 'Remember this',
        quote:
          '“You are braver than you believe, stronger than you seem, and loved more than you know.”',
        body: ['On the loud days and on the quiet ones.'],
        footer: 'carry this with you',
      },
    },
    {
      id: 'always',
      left: {
        kicker: 'One more thing',
        photoSlot: { label: 'you & me', caption: 'always in your corner' },
      },
      right: {
        kicker: 'Today & always',
        title: 'Happy birthday, {name}',
        body: [
          'I hope this year brings you every small, lovely thing you deserve.',
          'I am so lucky to be your sibling.',
        ],
        signoff: '— all my love, always',
      },
    },
  ],
};

// ── Phase 3 · Retro camera ───────────────────────────────────
export const camera = {
  kicker: 'The little red camera',
  title: 'Snap a birthday strip',
  prompt: 'Allow camera access to snap your birthday strip',
  enableLabel: 'Allow camera',
  checkingLabel: 'Waking up the camera…',
  deniedText: 'No camera? No problem — pick photos from your device instead.',
  unavailableText: 'This browser has no camera here. Pick photos from your device instead.',
  uploadLabel: 'Upload Photos',
  captureLabel: 'Snap',
  countdown: [3, 2, 1],
  countdownMs: 760,
  modes: [
    { value: 2, label: '2 pics' },
    { value: 4, label: '4 pics' },
  ],
  defaultMode: 4,
  lcdReady: 'READY',
  lcdLive: 'LIVE',
  shutterHint: 'or tap OK on the camera',
  resultKicker: 'Fresh from the darkroom',
  resultTitle: 'Your birthday strip',
  resultSubtitle: 'A tiny keepsake for the fridge door.',
  filters: [
    { id: 'vintage', label: 'Vintage' },
    { id: 'bw', label: 'B&W' },
    { id: 'color', label: 'Color' },
  ],
  defaultFilter: 'vintage',
  retakeLabel: 'Retake',
  downloadLabel: 'Download Photo Strip',
  nextLabel: 'Next',
  uploadHint: 'Choose 4 photos for the full strip, or fewer and we will fill the gaps.',
  uploadError: 'Those files did not open as photos. Please try JPG or PNG images.',
  cameraError: 'The camera did not start. Try again, or upload photos instead.',
  fileTooManyHint: 'Extra photos were skipped to fit your chosen strip size.',
};

// ── Phase 4 · Cake reveal ────────────────────────────────────
export const cake = {
  eyebrow: 'One last thing…',
  title: 'Make a wish',
  hint: 'Tap each candle to blow it out.',
  wishMade: 'Wish made. Keep it safe.',
  tag: 'Check the fridge 🎂',
  replayLabel: 'Replay surprise',
};
