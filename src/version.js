// The one place the game's version lives.
//
//   VERSION  what More shows, what feedback reports carry, and the Android
//            app's versionName (android/app/build.gradle reads this file; its
//            versionCode is major * 10000 + minor * 100 + patch). Bump it
//            before every Play upload: Play refuses a versionCode it has seen.
//            package.json carries the same string (a test keeps them equal).
//   BUILD    the day this version was cut, as YYYY-MM-DD.
//   COMMIT   empty in the repository; scripts/build_site.py writes the short
//            commit into the packaged copy, so a report says exactly which
//            build sent it.
//   CHANGES  release notes, newest first. The "What's new" sheet shows the
//            entries newer than the version a household last saw. Each item
//            is one short title and one or two sentences in the game's voice.
// No DOM and no imports: safe to load anywhere, including Node.

export const VERSION = '1.6.3';
export const BUILD = '2026-12-26';
export const COMMIT = '';

export const CHANGES = [
  {
    version: '1.6.3', date: '2026-12-26',
    items: [
      { title: 'Stitches for company', text: 'Mortimer and Thimble have crawled out of the toy box. Meet the stuffed animals or try either pattern in the studio. One button has given notice.' },
      { title: 'After dark', text: 'Eight adventures, three expeditions and five rooms have new scenery. Follow the glint. Something in the cupboard just tapped the glass.' },
      { title: 'A better alias', text: 'Try 256 names or write your own. Everyone already here keeps the name on their headstone.' },
      { title: 'A fresher shelf', text: 'Safari now picks up the latest character art when the game opens online. Use Check for updates under More to check an open game without clearing your shelf.' }
    ]
  },
  {
    version: '1.6.2', date: '2026-12-26',
    items: [
      { title: 'Every face on the shelf', text: 'All 16 families have their own illustrated features. Pick a face, fit a coat and see how your creature wears it. Old friends keep the parts you chose.' },
      { title: 'Signs of life', text: 'Watch a newt fan its gills or a toad puff its throat. Try See it move while you build.' },
      { title: 'Storybook ink', text: 'Give a drawing soft shadows and an outline, or keep your original strokes. Look for Scowl, Curious and Fangs on the stamp tray.' }
    ]
  },
  {
    version: '1.6.1', date: '2026-12-26',
    items: [
      { title: 'Familiar faces', text: 'Your residents kept their memories. Now they tilt their heads, listen and show off the legs you picked. Oswald heard that.' },
      { title: 'A hand with the ink', text: 'Find Undo and Eraser right beside your drawing. Try a wiggle to see how your sketch reacts.' },
      { title: 'A new witness', text: 'Glim the glowworm has taken the stand. The lamp has gone back to being furniture.' }
    ]
  },
  {
    version: '1.6.0', date: '2026-12-26',
    items: [
      { title: 'Made to measure', text: 'Choose how your resident moves and adjust the fit of hats and coats. Try Storm watcher or Dawn pilot, even on a drawing.' },
      { title: 'Room for friends', text: 'Share a parlour, ring a doorbell or take a case to a live jury. Invite the same friend to another game.' },
      { title: 'The midnight shift', text: 'Set the Clockwork Dials to midnight, collect weather in the museum and follow an airborne umbrella for three days.' },
      { title: 'Strange neighbours', text: 'Look in Decorate for eight combinations. A teacup and a phone can keep a resident gossiping for hours.' }
    ]
  },
  {
    version: '1.5.0', date: '2026-12-22',
    items: [
      { title: 'Life on the shelf', text: 'See what each resident remembers and wants on their card. Watch how old friends and rivals greet each other.' },
      { title: 'A room of their own', text: 'Pick an outfit at creation, earn new markings and match a room to their clothes. Friends can see their corner on visits.' },
      { title: 'Unfinished business', text: 'Open Stories for seasonal mysteries. Follow the clues over several days and choose how each case ends.' },
      { title: 'The family album', text: 'The museum keeps illustrated moments for you. Pin a favourite or turn it into a postcard.' }
    ]
  },
  {
    version: '1.4.0', date: '2026-12-22',
    items: [
      { title: 'The first key', text: 'Your first arrival brings a choice of rooms. Pick a key to change the shelf and earn your first five souls.' },
      { title: 'Shop with your own residents', text: 'Try room combinations, compare them with home and preview a friend’s style. Original testers keep all items.' },
      { title: 'The weekly post', text: 'Care, play and visits home fill a stamp book. Collect three stamps in one week for a bonus.' },
      { title: 'Postcards', text: 'Make a portrait, send a memory or show how your shelf looks in a new room.' },
      { title: 'After dark', text: 'Explore the new cabinet lighting and sound settings. Calm mode still keeps things quiet.' }
    ]
  },
  {
    version: '1.3.0',
    date: '2026-12-20',
    items: [
      { title: 'The puzzle cabinet', text: 'Light candles, find matching curios and trace a key’s path through 36 puzzles. Close a board at any time and pick up where you left off.' },
      { title: 'Daily trio', text: 'Solve the three marked puzzles for a daily bonus. A first solve can also build trust with your resident.' },
      { title: 'Find your next game', text: 'Jump to puzzles or adventures from your shelf. Search More to find games, tools and settings.' },
      { title: 'Accounts and cloud saves', text: 'Sign in from the first screen or the shelf. Your first cloud save starts automatically. You can still play solo without an account.' },
      { title: 'Play together', text: 'Choose a friend for a duel, a joint case or a prediction. Pin friends on this device and check their post separately.' },
      { title: 'My items', text: 'Open My items to check your account unlocks. Original testers have access to all styles and studio tools.' },
      { title: 'Personal care', text: 'Move straight from one resident to the next one who needs your attention.' },
      { title: 'Landscape play', text: 'On a phone turned sideways, the navigation sits beside the shelf.' }
    ]
  },
  {
    version: '1.2.2',
    date: '2026-11-29',
    items: [
      { title: 'How they would get on', text: 'Open a friend’s household to pair one of your residents with one of theirs. See whether they are a natural feud or thick as thieves, and serve papers or send a visitor from the match.' },
      { title: 'Visiting a friend’s shelf', text: 'A friend’s household and friendship level now sit at the top of their card. Wave or poke any resident for a live reaction, or tap them on the miniature shelf to jump to their card.' },
      { title: 'A tidier postbox', text: 'Filter incoming post by unread, court, visits and gifts, or games and mischief, with colour tags for every kind of letter and parcel.' },
      { title: 'The Gazette, Parlour and Directory', text: 'The Neighbourhood Gazette has a proper broadsheet masthead and folds long editions neatly. Parlour answers now note whether two households were of two minds or divided.' },
      { title: 'Arcade medals in backups', text: 'Reloading a modern household backup keeps the exact arcade medals earned under the current rules rather than awarding old score thresholds.' }
    ]
  },
  {
    version: '1.2.1',
    date: '2026-11-11',
    items: [
      { title: 'Why you got those stars', text: 'The end of a Shelf Court episode now says where each star came from: the ruling, the ratings and the jury, and how near you were.' },
      { title: 'Your record on the bench', text: 'The Court lobby keeps your record: how often you ruled right and your longest run of three-star episodes.' },
      { title: 'A tidier episode guide', text: 'Narrow the episode guide to what is unaired, under three stars, or still hiding a version.' },
      { title: 'Arcade records', text: 'Each game remembers your best combo, tallest stack and the rest, and says so when a run beats one.' },
      { title: 'Advice, and bragging', text: 'A short run ends with one line of advice. Any scoring run can be sent to a friend as a picture.' }
    ]
  },
  {
    version: '1.2.0',
    date: '2026-11-11',
    items: [
      { title: 'Friends has its own door', text: 'Friends now sits in the bar at the bottom. Send one invitation link and a newcomer arrives already asking to be your friend.' },
      { title: 'Signing in, without the paperwork', text: 'Type your email, then the code it sends. That keeps the shelf safe and opens it on any device. Friends also works without email, at your own risk.' },
      { title: 'The Neighbourhood Gazette', text: 'A small newspaper about what your friends’ households have been up to. React with a sticker. “Print my news” switches your own headlines off.' },
      { title: 'The case of the week', text: 'Every household hears the same Shelf Court case each week. Rule on it and the lobby and the Gazette show how the whole neighbourhood ruled.' },
      { title: 'Share the verdict', text: 'After an episode, Share the verdict makes a picture of the case, both parties and your ruling. Send it to the losing side.' },
      { title: 'Find players', text: 'List yourself to be found by name, or share a broad area to meet players nearby. Both are off until you choose, and exact locations are never sent.' },
      { title: 'Parlour predictions', text: 'Answer a question, then seal it and send it to a friend. Neither answer is shown until both are in.' },
      { title: 'Install, and word from friends', text: 'More → Install puts the game on your home screen. Then turn on notifications in Friends to hear about papers, trades and visitors. On an iPhone, install first.' }
    ]
  },
  {
    version: '1.1.0',
    date: '2026-10-11',
    items: [
      { title: 'The Almanac and Thin Season', text: 'A chapter a month, with thirty tiers of prizes. Missed curios turn up in Back Issues. From 15 October to 2 November, coffins can also hold seasonal curios that stay in the cabinet afterwards.' },
      { title: 'Directions and Calm mode', text: 'New households get a six-step tour and one card saying what to do next. Help → Glossary explains the numbers; More → Calm mode reduces background movement.' },
      { title: 'The Postbox', text: 'Visit friends, invite their residents to stay, send treats, wave and sign guestbooks. Residents come home with postcards and souvenirs. The postbox keeps the replies together.' },
      { title: 'Trades', text: 'Give or swap spare curios and residents with friends, with counter-offers and a final confirmation. Packed residents stay on the shelf until the trade is sealed.' },
      { title: 'The Joint Bench', text: 'Serve papers for a friend to judge. Both rulings stay sealed until the second judge finishes, then the Bench reveals whether you agreed. Ordinary Court also has reruns, an Objection and a bench career.' },
      { title: 'Covens and Mischief', text: 'Start or join a coven for shared weekly goals and a notice board. Friends can also send hexes, offer care help and visit seasonal trick-or-treat doors.' },
      { title: 'Company for expeditions', text: 'Hire a friend’s resident, challenge them to an arcade duel, or introduce residents to raise foundlings and start pen-pal letters.' },
      { title: 'Help improve Shelf Life', text: 'Review a problem report before sending it, or queue it offline. More controls play-day counting. Tester tools mark the save so test scores stay out of competition.' }
    ]
  }
];

// [major, minor, patch] from "1.2.3"; anything unreadable is [0, 0, 0].
export function versionParts(value) {
  const m = String(value ?? '').match(/^(\d{1,3})\.(\d{1,2})\.(\d{1,2})$/);
  return m ? m.slice(1).map(Number) : [0, 0, 0];
}

// Negative when a is older than b, positive when newer, 0 when equal.
export function compareVersions(a, b) {
  const x = versionParts(a), y = versionParts(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

// The Android versionCode for a version, as android/app/build.gradle works it out.
export function versionCode(value = VERSION) {
  const [major, minor, patch] = versionParts(value);
  return major * 10000 + minor * 100 + patch;
}

// "Shelf Life 1.1.0 · build 2026-10-11", with the commit when the build has one.
export function versionLine({ version = VERSION, build = BUILD, commit = COMMIT } = {}) {
  return 'Shelf Life ' + version + ' · build ' + build + (commit ? ' (' + commit + ')' : '');
}

// Release notes newer than `seen` and no newer than `current`, newest first.
// A household several versions behind sees at most the last two releases.
export function changesSince(seen, { current = VERSION, changes = CHANGES, limit = 2 } = {}) {
  return changes
    .filter(release => compareVersions(release.version, current) <= 0 && (!seen || compareVersions(release.version, seen) > 0))
    .slice(0, limit);
}
