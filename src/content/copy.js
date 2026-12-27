/* ================= CARE COPY =================
   Every pool below is consumed in a specific sentence position. Before adding a line,
   check where it actually lands:

   COMPLAINTS / HAPPY_NOTES  -> a shelf note bylined with the pet's own name, so they
                                read as third-person observations about that pet.
   CARE_LINES / OVERFED /
   ASLEEP_LINES              -> a toast, rendered as "<PetName>: <line>", so the line
                                must be a report on what the pet just did.
   EVENTS                    -> bylined "the shelf". No single pet is the subject.
   ORIGINS/HABITS/CLOSERS    -> the bio, assembled as
                                ORIGIN + ' ' + HABIT + ' ' + trait.blurb + ' ' + CLOSER,
                                so each has to be a complete standalone sentence.
   GRUDGE_LINES              -> bylined with the pet's name, and {n} is that same pet.
   STREAK_LINES              -> bylined "the shelf". {d} is the day count.

   THE TEST FOR A LINE IN HERE (docs/comedy-direction.md, rule A2): a line that would
   survive being said by an adult in a flatshare is not a Shelf Life line. These are
   four inches tall, wrong-textured, sitting in numbered slots six to a row, and
   nothing here can end. If none of that is doing work, the line is doing nothing.

   The pools above are rendered raw, so they carry no placeholders and no cast: a
   one-pet shelf on its first hour must get full-strength material out of them. The
   state-aware pools further down are the opposite — every one declares its required
   substitutions in TEMPLATE_SUBS and is only fired when engine/loop.js can supply
   them from the save file. Never write a number these pools cannot prove. */
export const NEED_LABEL = { food: 'Fed', fuss: 'Fussed', clean: 'Clean' };
// Points lost per waking hour. With the night discount in engine/tick.js a
// full day away drains about three quarters of a need, never all of it.
export const DECAY = { food: 4.2, fuss: 3.6, clean: 2.8 };

export const COMPLAINTS = {
  food: {
    annoyed: [
      'Is chewing the shelf. Slowly, so you hear the wood give.',
      'Climbed into the empty bowl and laid itself out like an entrée.',
      'Drew a biscuit on the wood in dust. Licked the drawing clean.',
      'Turned the bowl upside down and is sulking inside the darkness.',
      'Is rationing one crumb by cutting it into funerals.',
      'Pushed the empty bowl over the edge out of pure principle.',
      'Says it is not hungry. Has eulogised three dinners it once had.',
      'Dressed a crumb in lint to make it bigger. Ate the lint first.',
      'Is giving the last crumb a burial. The grave is its mouth.',
      'Found a shrivelled raisin and asked if it was a cousin.',
      'Bit the painted biscuit off its bowl. The bowl is down one.',
      'Held a séance for the last crumb. Asked if it brought friends.',
      'Is holding the empty bowl up like a beggar outside a crypt.',
      'Chewed the corner off its nameplate. Kept going past its first name.',
      'Is measuring the distance between its mouth and a passing moth.',
      'Put the bowl on its head. Not coming off until something enters it.',
      'Licked the glaze off one rim. That side of the bowl is raw now.',
      'Has been staring into the empty bowl like it owes rent.',
      'Set a tiny place setting for dinner. The fork is a lost tooth.',
      'Is chewing its own loose thread to stay in practice.',
      'Breathed softly on a dead fly, hoping to soften the crust.',
      'Left a ransom note for a biscuit. The hostage is its own bowl.',
      'Is eating the shadow of a passing hand. Reports it is light.',
      'Arranged three crumbs in size order and ate the middle one for balance.'
    ],
    furious: [
      'Ate four inches of shelf and is standing on the hole.',
      'Cannot starve. Looked into it. Is furious about the loophole.',
      'Bit straight through the ceramic bowl. Its teeth did not notice.',
      'Has sorted the entire shelf into “food” and “food with attitude”.',
      'Chewed one corner of the plank into a neat curve. Took six hours.',
      'Ate a screw out of the bracket. The bracket was holding this up.',
      'Is gnawing its own slot number off the wood in protest.',
      'Tried eating its own shadow. Blew on it to cool it down first.',
      'Threatened to eat the shelf. It is four inches tall. It has begun.',
      'Ate the eraser. The eraser was its own size. No regrets.',
      'Bit the iron bracket. The bracket is still humming nervously.',
      'Took a bite out of the front edge. Exact match for its jaw.',
      'Lunged for your finger, got the dust cloth, is swallowing the cloth.',
      'Is chewing the shelf from underneath. You can hear the rhythm.',
      'Tried to look gaunt and wasting. Its sewn mould allows one shape.',
      'Ate the painted line between slots. Territory is open now.',
      'Ate the note saying it was hungry. Requests thicker stock next time.',
      'Chewed a hole through its menu. Asked if the cover counts as bread.',
      'Tried to swallow a penny. Kept it for the metallic confidence.',
      'Drafted a last will leaving its empty bowl to the next beetle.',
      'Opened its mouth at the room and left it open until something flew in.',
      'Sharpened one crooked tooth on the bowl rim. Purely for dinner.',
      'Walked to the edge for a crumb on the floor. Took the drop seriously.',
      'Ate the glue off the back of its own nameplate. Feels taller.',
      'Is chewing the plank right beside the bracket. Pure spite.',
      'Swallowed a button it found in the dust. Now rattles when mad.',
      'Practised biting a thumb-sized piece of wood. Kept good posture.'
    ]
  },
  fuss: {
    annoyed: [
      'Waited at the front edge. You walked past twice and blinked.',
      'Sat up at footsteps. It was the radiator. Embarrassing for both.',
      'Fainted into your palm. Missed the palm. Still committed to the corpse.',
      'Rehearsed a chat with you in the dust. Got both parts wrong.',
      'Practised looking orphaned in the mirror. Orphaned the mirror too.',
      'Turned its back, then peeked over one shoulder to check the damage.',
      'Wrote “FREE TO GOOD CRYPT” on its nameplate. Underlined “good”.',
      'Followed your passing hand with its whole body. Tipped over.',
      'Is holding one stubby arm up like a Victorian waif since noon.',
      'Sat up when the kettle clicked. It thinks the kettle summons you.',
      'Wrapped itself in a tissue like a tiny parcel. Cleared its throat twice.',
      'Leaned against the bowl the way it wishes it could lean on a thumb.',
      'Moved into the patch of sunlight. The sun moved. It stayed bitter.',
      'Read its own corkboard note and looked up expecting applause.',
      'Is keeping score of who you picked up first. Not this one.',
      'Tucked its teeth away to look appealing. Looked mildly worse.',
      'Arranged itself like a mournful Victorian painting. Holds the pose.',
      'Would like to be held. Would rather haunt you than admit it.',
      'Patted its own head twice. Reports the technique is inadequate.',
      'Stared at the doorknob until its glass eye dried out.',
      'Left a tiny bouquet of lint at the front. Nobody came to collect.',
      'Practised being scooped up against the curve of the bowl.',
      'Waved slowly at your shadow on the wall. The shadow waved nothing back.',
      'Kept its eyes wide open so you would feel guilty for not looking.'
    ],
    furious: [
      'Turned to face the wall. Does not tire. Can do this for decades.',
      'Tried to slam a door. Has only the bowl. Slammed inside it.',
      'Says it needs nobody. Is four inches tall on a shelf you built.',
      'Forgot your name on purpose. Practising mispronouncing it.',
      'Playing dead for attention. Forgot to stop side-eyeing your dusting.',
      'Refuses to be picked up. Made itself heavier. Weighs the exact same.',
      'Retreated six inches to the back wall. The march took an hour.',
      'Went rigor-mortis stiff. Move it and it slides straight back.',
      'Wrote a dramatic farewell note. Has literally nowhere to go.',
      'Is not speaking to you. Announces this loudly every ten minutes.',
      'Replaced your drawn face with a thumbprint. Kept the useful bit.',
      'Turned its nameplate to the wall too. Both of them shun you.',
      'Built a tiny headstone from a crumb. Ate it mid-sob.',
      'Pushed the bowl onto its side like a barricade. Behind it now.',
      'Dug a shallow grave in the dust. Will not lie down until you watch.',
      'Crossed out its slot number. Refuses to be filed like a corpse.',
      'Sat on the front edge with both heels dangling over the drop.',
      'Practised biting the hand that feeds it. Kept the teeth clean.',
      'Pulled a tissue over its face like a morgue sheet. Peeks occasionally.',
      'Is humming a funeral march into the wood grain. Slow tempo.',
      'Staged a tiny hunger strike for affection. Has poor follow-through.',
      'Gave its own shadow a hug in front of you. Deeply passive-aggressive.',
      'Moved its belongings to the far corner. Just one crumb and a grudge.',
      'Flipped its corkboard note face down and sat directly on it.',
      'Started addressing its sighs to the ceiling fan instead of you.'
    ]
  },
  clean: {
    annoyed: [
      'Something fuzzy is growing on its back. It named the fuzz.',
      'Tacky to the touch. Leaves a fingerprint and steals part of yours.',
      'Developed a damp new texture. Oddly proud of it.',
      'Left a suspicious ring on the wood. The ring refuses to dry.',
      'Furred with grey dust. Calls it a winter coat.',
      'The mildew on its shoulder has mildew. It is a grandparent now.',
      'Smells like a doll’s house after a minor flood and a funeral.',
      'Sticky enough that two crumbs and a hair now count as luggage.',
      'Stopped being wiped down and started negotiating terms.',
      'Has a crumb glued to its forehead. Bows to introduce it.',
      'Leaves darker prints each time it shifts across the wood.',
      'Spotted the cloth nearby and backed four inches into the shadow.',
      'Parted the dust down the middle of its scalp. Neater than its face.',
      'Wears a hair longer than itself like a pageant sash.',
      'A speck of lint moved onto its elbow. It considers it a tenant.',
      'Has enough dust along its back to leave a note in. Someone did.',
      'Turned the shade of the plank on its flat side. Camouflage or grime.',
      'Leaves a mark on the cloth now, instead of the other way round.',
      'Scratched its back. Something in the dust politely scratched back.',
      'Smells faintly of cellar steps and damp felt.',
      'Was clean on Tuesday. Both it and the shelf dispute Wednesday.',
      'Picked up a dead gnat on its hem. Calls it a brooch.',
      'A sticky patch on one cheek keeps catching the passing breeze.',
      'Polished one tooth with its sleeve. The rest remain gothic.'
    ],
    furious: [
      'The dust on it stands upright by itself. It is load-bearing now.',
      'A crumb fused to its chest. It has started feeding the crumb.',
      'The wood underneath has gone spongy. That inch is marshland now.',
      'Left a snail trail to the edge and back. Still glistening.',
      'Something moved in underneath it. Complains about the rent.',
      'Leaned against the wall and came away carrying wallpaper.',
      'Has started to gleam. Nothing properly clean shines like that.',
      'The bathwater saw it coming and tried to climb back up the tap.',
      'Destroyed two paper towels in self-defence. Both surrendered.',
      'Its slot permanently absorbed its colour. No sanding will help.',
      'Left a silhouette on the plank shaped like a tiny crime scene.',
      'You will need rubber gloves. You will not get the gloves back.',
      'Stinks. Insists the shelf stinks. The shelf was innocent on Monday.',
      'The dust closed right over it. Something inside is still breathing.',
      'Stuck fast to the wood. Lifted cleanly with a splinter attached.',
      'One clean spot under its left foot. Stands on it to hide the shame.',
      'The bowl has a tide mark shaped like its exact bottom.',
      'A second crumb joined the first. Now raising a family on its belly.',
      'The fuzz on its side leans toward the lamp like a haunted fern.',
      'Lay down inside its own dirt outline to preview a murder scene.',
      'Grew a second texture directly over the first. Neither is dry.',
      'Wiped back when you wiped it. Left a tiny damp slap on the cloth.',
      'Stuck a crumb to its ribs and calls it meal prep. Will bite.',
      'Left a greasy handprint on the mirror. The print blinked twice.',
      'Its stitching is holding together mostly out of dried gravy.',
      'A moth landed on it, panicked, and wiped its own feet on the way out.',
      'Looks like it was dug up twice and dried behind a boiler.',
      'Leaves a faint fog on the glass whenever it breathes near it.'
    ]
  }
};

/* Lever 1 in the highest-frequency slot, without a script: the same complaint with
   a neighbour physically in it. {n} is a pet in an adjacent slot, so engine/loop.js
   only draws from here when there is one. The base COMPLAINTS pools stay cast-free
   so an hour-old, one-pet shelf still gets everything. */
export const NEIGHBOR_COMPLAINTS = {
  food: [
    'Went to bite {n}. Got tired halfway. Is now resting against {n} with its mouth open.',
    'Has been watching {n} eat. Has not blinked. Has moved one inch closer.',
    'Told {n} it could go another day. {n} did not ask.',
    'Has put {n} on a list of things that are technically food.',
    'Ate the crumb {n} was saving and sat down in the space it left.',
    'Is standing between {n} and the bowl. The bowl is empty. This is the point.',
    'Has moved its bowl into {n}’s slot and is eating nothing in there.',
    'Licked {n}. Reports that {n} tastes of dust. Has gone back to check.',
    'Has eaten the crumbs from around {n} in a circle. {n} is standing in a clean ring.',
    'Asked {n} what {n} had for breakfast. {n} had nothing. It has asked again.',
    'Is sharing a crumb with {n}. {n} has not been told.'
  ],
  fuss: [
    'Has moved so that {n} is between it and you. It has been there an hour.',
    'Watched you pick up {n}. Has not turned round since.',
    'Told {n} it does not need anybody. {n} was asleep for all of it.',
    'Sat down against {n} because {n} was warm and there was nothing else warm.',
    'Has stopped speaking to you and started speaking to {n}, at your volume.',
    'Asked {n} whether you had said anything about it. You had not.',
    'Has been leaning on {n} for an hour. {n} has been leaning back for fifty minutes.',
    'Went to the front when {n} was picked up. Stayed there when {n} was put down.',
    'Has copied how {n} sits. {n} gets picked up. It has not worked yet.',
    'Is facing {n} instead of the room. {n} is facing the wall. Nobody is facing you.',
    'Told {n} you were probably busy. {n} agreed. It said it again.'
  ],
  clean: [
    'Has leaned on {n}. {n} has taken some of it.',
    'Wiped itself on {n} and walked off four inches.',
    'Says {n} is worse. {n} is dry. {n} has been dry all week.',
    'Something has spread from it to {n}, in a straight line, along the wood.',
    'Sat next to {n} for an hour. There is now a ring around both of them.',
    'Has been asked by {n} to move. Has moved half an inch.',
    'Has left a print on {n}. {n} has left it there.',
    'Is drying itself on {n}. {n} was dry.',
    'Has been sitting in {n}’s ring. It has a ring of its own. It prefers {n}’s.',
    'Something has passed from it to {n} overnight. {n} has gone the same shade down one side.',
    'Has been standing downwind of {n} so the smell would be {n}’s.'
  ]
};

export const CARE_LINES = {
  food: [
    'Ate. Said nothing. Guarded the empty bowl with both elbows.',
    'Swallowed the whole thing, then climbed in to check for survivors.',
    'Dragged dinner behind the bowl. You could still see every tooth working.',
    'Ate half. Sat on the other half like a damp little hen.',
    'Finished the crumb. Licked your fingerprint off the wood for dessert.',
    'Licked the bowl so hard it migrated an inch. Followed it.',
    'Ate with both hands. It definitely had fewer hands yesterday.',
    'Braced both feet against the rim and hauled the crumb in alive.',
    'Ate it, flipped the bowl over, waited for the chewing noise to stop.',
    'Wanted something else. Ate this anyway. Still wants something else.',
    'Held dinner up to the light, checked for organs, ate it anyway.',
    'Held a respectful silence for the crumb. Chewed straight through it.',
    'Took a bite wider than its head. Waited politely for the seams to cope.',
    'Ate lying flat inside the bowl. Understands open caskets now.',
    'Pushed the empty bowl back toward you. No tip left.',
    'Inhaled it before chewing. Sat down. Hiccupped a single stitch.',
    'Ate like a condemned man. Has survived eleven thousand last meals.',
    'Held a wake for the crumb, then ate the lint wreath too.',
    'Chewed with its mouth wide open. Wanted a reliable witness.',
    'Burped, and a surprised moth tumbled out. Neither apologised.',
    'Said grace to the floorboards. Something underneath whispered amen.',
    'Ate cleanly, then eyed your thumb like a second course.',
    'Cleared the bowl, licked the rim, checked under the bowl for twins.',
    'Ate in pitch dark behind its nameplate. Only the teeth glowed.',
    'Tucked a spare speck beneath its chin “for the afterlife”.',
    'Ate, fell asleep on the rim, kept chomping softly in its dreams.'
  ],
  fuss: [
    'Leaned into your thumb. Something inside clicked back into place.',
    'Fell asleep clinging to your fingertip. Refuses to release the hostage.',
    'Shut its eyes and went limp in half a second. Unsettlingly soft.',
    'Allowed it. Sat down afterwards right where your knuckles were.',
    'Purred softly, then acted like it had been threatened into it.',
    'Purred. An answering rattle ticked back from inside the plank.',
    'Rolled onto its back for better access. Like a cooperative beetle.',
    'Pressed its forehead to your nail and dropped a loose tooth into your palm.',
    'Tried to purr. Sounded like a tiny coffin dragging over gravel.',
    'Rested its crooked teeth against your finger. Strangely gentle.',
    'Went totally limp. Stitches held; stuffing pooled in its ankles.',
    'Put its whole weight against your thumb. Almost two ounces of devotion.',
    'Climbed onto your finger and refused eviction. Took a short tour.',
    'Leaned so hard into your hand it toppled sideways when you stopped.',
    'Warmed in your palm. A cooler spot nearby warmed to match.',
    'Pressed into your fingertip until the stitch marks showed in your skin.',
    'Kept one chilly paw on your knuckle for the entire transaction.',
    'Purred so hard a button rattled loose. You own the button now.',
    'Played dead like a silent-film widow. Peeked to check your sorrow.',
    'Pressed a cold cheek to your palm and sighed “warm” like a ghost.',
    'Let you scratch its chin, then whispered a plausible death date.',
    'Found the pulse in your wrist and listened to it like a tiny radio.',
    'Closed its mismatched eyes and leaned where your hand used to be.',
    'Purred directly into the wood. Its nameplate vibrated happily.',
    'Offered its good side for petting. Neither side is objectively good.'
  ],
  clean: [
    'Lifted its chin for the cloth. There was extra chin underneath.',
    'Fit entirely inside the rag. Was carried like a suspect parcel.',
    'Crawled inside the cloth and sealed it. The cloth began breathing.',
    'Washed behind its ears. Discovered a smaller pair behind those.',
    'Smells of nothing now. Deeply prefers smelling of something.',
    'Came out spotless. Rubbed a little grave-dust back on for character.',
    'Lifted a seam for wiping. Found a spare fold facing the wrong way.',
    'Bit the cloth once. Released it the instant you found the itchy spot.',
    'Dried against your wrist. Left an outline with one finger too many.',
    'Admired both clean feet. Lifted both to check. Toppled over.',
    'Squeaked during scrubbing. Both of you pretended not to hear.',
    'Shook itself dry. Looked genuinely startled that you got wet.',
    'Came out a shade brighter. Asked if the scowl washes off too.',
    'Was rinsed off. Something tiny fell out. It disowned it immediately.',
    'Raised its arms. You wiped one, the other, and the mysterious third.',
    'Patted damp stuffing back inside a seam. Kept a tuft to floss with.',
    'Scrubbed until something that was not dirt waved and slid down the sink.',
    'Came out so clean it looks embalmed. Thrilled. Requests velvet.',
    'Crossed both arms on its chest and lay still like a little corpse.',
    'Rinse water turned grey, then red, then clear. Claims that is Tuesday.',
    'Let you polish its face, then immediately rolled in ash like a badger.',
    'Wiped squeaky clean. Tested the squeak three more times on purpose.',
    'Checked the dust pile straight afterwards to make sure nothing died.',
    'Came out smelling of lemon soap. Looks thoroughly betrayed.',
    'Stood stiffly in the towel like a Victorian child awaiting pneumonia.'
  ]
};

export const OVERFED = {
  food: [
    'Was not hungry. Ate it anyway. Now visibly wider.',
    'Refused politely, then dragged it behind its nameplate for later.',
    'Full and horizontal. Requested lilies in case it cannot stand up.',
    'Ate past dignity and has zero plans to recover it.',
    'No longer fits inside its own bowl. Blames the ceramic.',
    'Hid the spare helping beneath itself. Looks like a rushed burial.',
    'Swore on its life it was full. Immortal. Ate it immediately.',
    'Ate until perfectly spherical. Cannot see its feet; stopped checking.',
    'Took it, marched to the edge, dropped it off, asked for another.',
    'Lies on its back with one crumb resting on its belly like an urn.',
    'Stuffed the extra beneath its nameplate. The plate now lists portside.',
    'Patting its taut stitches with the confidence of a stuffed tick.'
  ],
  fuss: [
    'Wriggled free. You are officially the clingy one now.',
    'Had enough. Will demand more in ten minutes. Knows the irony.',
    'Went corpse-limp to make you stop. Regrets how well it worked.',
    'Asked for space. Got it. Immediately moved four inches closer.',
    'Walked off mid-pet purely to prove its stitches still work.',
    'Fussed so flat it could be mailed. Currently shopping for a stamp.',
    'Overheated completely and blames your reckless palm.',
    'Slowly reinflating to its usual lumpy shape after the affection.',
    'Strolled four inches away and checked back to confirm your grief.',
    'Retreated underneath the bowl. The bowl means “closed for business”.',
    'Stroked backwards once. Spending the hour re-aligning its fuzz.',
    'Issued a gentle warning nibble. Only broke its own dignity.'
  ],
  clean: [
    'Already clean. This legally counts as harassment.',
    'Was dry and spotless. Now damp and furious. Bravo.',
    'Claims you are scrubbing away its load-bearing personality.',
    'Wiped straight down to the base layer. There used to be more.',
    'Squeaks now. Never squeaked before today.',
    'So spotless it looks newly stitched. Introducing itself coldly.',
    'Convinced you are erasing it. Offers the uglier side as tribute.',
    'Slightly translucent in the corners now. That was not the brief.',
    'The washcloth has memorised its shape. Far too intimate.',
    'Was clean. Now clean, cross, and half an inch shrunken.',
    'Confiscated the cloth and sits on it to prevent further incidents.',
    'Smells aggressively fresh. Looks insulted by its own cleanliness.'
  ]
};

export const HAPPY_NOTES = [
  'Is content. Do not make eye contact about it.',
  'Baked in a sunbeam until warm straight through the stuffing.',
  'Sat directly on your pen. Considers this true love.',
  'Has decided not to haunt you. For now.',
  'Napped belly-up in plain sight. Four inches of reckless trust.',
  'Hummed a cheerful dirge. Stopped the instant you looked over.',
  'Left the nicest end of the plank free. Denies any kindness.',
  'Started to file a grievance, forgot the point, napped instead.',
  'Found asleep facing the open door. Rare optimism.',
  'Zero complaints today. Requests this be recorded as eerie.',
  'Smiled briefly. All fourteen crooked teeth made it.',
  'Against all evidence and breeding, genuinely happy.',
  'Survived a whole afternoon without blaming an inanimate object.',
  'Let you leave the room without a parting glare. Historic.',
  'Sat in your palm without checking for escape routes.',
  'Fits cleanly inside a teacup and spent all afternoon proving it.',
  'Made one happy clicking noise, then repeated it to be sure.',
  'Fine since Tuesday. Nobody has had the nerve to investigate.',
  'Fell asleep in the bowl with one stitched foot dangling out.',
  'Hummed softly into the grain all afternoon. Wood feels friendly.',
  'Chased a slow sunbeam across the plank, one inch at a time.',
  'Sprawled flat on its back with all four limbs out. Pure bliss.',
  'Waited at the edge for you and forgot to pretend it had not.',
  'Purred at the radiator. The radiator was off. Didn’t matter.',
  'Rolled a prime crumb to the front edge. Apparently a gift for you.',
  'Built a tidy nest out of lint and looks absurdly proud of it.',
  'Watched a moth for an hour and chose mercy over snacks.',
  'Slept leaning against its nameplate like a fancy brass headboard.',
  'Quietly thrilled about something all morning. It is a button.',
  'Perched on your finger surveying the room like a tiny gargoyle.',
  'Never once faced the wall today. The wall misses the tension.',
  'Slept dead-centre in its slot and woke up in the same spot.',
  'Raised its chin for scratching like a very small, damp baron.',
  'Has one crumb, one sunbeam, and no follow-up questions.',
  'Watched the moonlight glide past, then dozed off smiling.',
  'Actually liked its new slot. Sat down without sulking once.',
  'Still warm from earlier fuss. Holding very still to trap it.',
  'Fell asleep with one hand protecting a crumb. Both are fine.',
  'Read its own corkboard note and chose to leave it pinned up.',
  'Posed upright with terrific posture after you set it straight.',
  'Counted its teeth and came up even. Good day.',
  'Dangled happily off a dry tissue edge like a hammock.',
  'Allowed a beetle to cross its slot unchallenged. Diplomacy.',
  'Found a warm nail-head and adopted it as a footstool.',
  'Picked a dead daisy off the sill and tucked it behind one ear.',
  'Stopped planning minor revenge long enough to sneeze contentedly.',
  'Content enough that its resting scowl softened by a millimetre.'
];

/* What the board says about a sleeper. This slot used to hold one hardcoded string
   ("Asleep. Has left a note reading later.") for every nocturnal creature on every
   check, forever. It is third-person reportage, unlike its first-person twin
   DREAM_LINES in content/inner.js, which is what the same creature is dreaming. */
export const SLEEPING_NOTES = [
  'Asleep. Pinned a tiny note reading “later”.',
  'Asleep facing the wall. Arranged itself like a fossil.',
  'Asleep with one stubby arm dangling dramatically over the edge.',
  'Out cold since the lamp went off. Nothing filed since.',
  'Out cold clutching a mystery button. Refuses to loosen its grip.',
  'Asleep in the exact position it claims ruins its spine.',
  'Fell asleep mid-grudge. The grievance remains technically open.',
  'Snoring softly. The sound carries like a distant chainsaw for ants.',
  'Asleep on the warmest knot of wood. Found it in total darkness.',
  'Asleep with both eyes slightly open. For aesthetic reasons.',
  'Tucked inside an empty tea-light cup. Claims it is a mausoleum.',
  'Asleep. Will deny the entire afternoon ever occurred.'
];
export const ASLEEP_LINES = [
  'Was asleep. Now awake and compiling your obituary.',
  'You woke it. It has eternity to remember your face.',
  'It is daytime. It is nocturnal. You chose violence.',
  'Cracked one eye open, shut it. That was your full meeting.',
  'Surfaced, spotted you, sank back under the lint.',
  'Went straight back to sleep, noticeably louder this time.',
  'Technically awake. Spiritually still buried in dust.',
  'Was warm and neatly folded. Now neither.',
  'Muttered in its sleep. Pronounced your name clearly.',
  'Shifted four inches while unconscious. Has not noticed yet.',
  'Slept right through the fuss. File a fresh appointment.',
  'Folded in half like an accordion. Unfolding takes a minute.',
  'Snapped both eyes open at once. Never a promising sign.',
  'Checked your hand, checked the empty bowl, shut down again.',
  'Still asleep standing up. Gently leaned three degrees left.',
  'Sighed deeply in a dream. A puff of dust rolled off the edge.',
  'Legs were twitching mid-chase. You ruined the catch.',
  'Woke, swallowed one stray crumb, went instantly dead again.',
  'Awake, pretending to be a corpse. Shut its eyes far too hard.',
  'Was asleep in the bowl. Now glaring from the bowl. Still inside.'
];

/* Overnight and shelf-level. Bylined "the shelf", no cast, no speaker — form 5
   (found object) and the raw material for form 4 (list). The unit of measurement
   here is the inch and the slot, because that is the size of the world. */
export const EVENTS = [
  'Everything on the shelf shifted one inch left overnight. Even the shelf.',
  'A tiny wreath sits on the empty slot. Addressed “to whoever is next”.',
  'The houseplant was replanted facing away from the window. Looks relieved.',
  'Someone chalked a pentagram under a bowl. Badly drawn. Worked anyway.',
  'Small dusty footprints cross the wall and ceiling. All wearing heels.',
  'A four-inch funeral marched past at 3am. Nobody here got an invite.',
  'The drawer breathed slowly all night, contented, like it just ate.',
  'A note slid under the door reads “WE KNOW”. Nobody claimed it.',
  'A spare tooth appeared on the floor. Every mouth checked out full.',
  'Every resident faced the exact same corner at dawn. Nobody moved them.',
  'A new chore chart ends in an eighth column headed “AFTER”.',
  'One empty slot gathered deeper dust than the rest. Clearly reserved.',
  'Something tiny is buried in the flowerpot. Leave the trowel alone.',
  'Something perched on the top shelf overnight. Nothing here can climb.',
  'A neat doorway was chewed into the baseboard, exactly four inches high.',
  'Something hummed a lullaby after midnight. It knew every verse.',
  'A second pair of dusty footprints walks beside the first, then vanishes.',
  'The room temperature dropped for six minutes at 3am. Properly noted.',
  'Every mirror and shiny spoon was turned to face the wall by sunrise.',
  'Something under the floorboards counted to nine, sighed, started over.',
  'A map drawn beneath the plank shows this exact room from above.',
  'A polite trail of crumbs leads straight off the front cliff edge.',
  'A bottle cap became a hot tub. Lukewarm tap water, questionable foam.',
  'A knotted thread rope hangs off the edge. Ends three feet short.',
  'The bracket held four screws on Monday. Three remain. Nobody confessed.',
  'A folded receipt serves as a guest bed. Too short for everyone.',
  'A matchstick ladder appeared. It only reaches the shelf it stands on.',
  'Strong smell of singed dust. Nothing on this entire wall plugs in.',
  'A massive dust bunny was chased into the corner. It looked traumatised.',
  'The hallway clock stopped at 3:14am three nights running.',
  'A damp ring formed on the dry wood. Nobody here owns a mug.',
  'The plank creaked at 4am beneath a guest nobody could see.',
  'A loose tuft of dryer lint got the sunny slot. Must be visiting.',
  'A paper sign taped underneath reads “MIND YOUR HEAD”. Written for you.',
  'An extra tooth appeared in the mug. Not the same one as yesterday.',
  'Tiny neat handwriting covers the underside. All complaining about drafts.',
  'A single raisin rests dead-centre on a napkin like a museum exhibit.',
  'Every nameplate stood perfectly straight by morning. Unnaturally so.',
  'A smaller rival shelf was sketched in pencil on the wall below.',
  'The pink eraser vanished. Only a clean eraser-shaped void remains.',
  'Every empty bowl held one crisp crumb at dawn. Zero delivery notes.',
  'A tiny tally scratched beneath the plank stopped at four, crossed through.',
  'Dust was swept into a corner and sculpted into a smaller shelf.',
  'A thumbprint on the polished wood is far too miniature to be yours.',
  'The bedroom lamp flickered once per occupied slot, then behaved.',
  'A moth died dramatically near the front edge. Someone drew a chalk outline.',
  'A single crumb travelled end-to-end overnight. Took seven exhausting hours.',
  'Sharp smell of wet wool coat in the room. Nobody owns wool.',
  'A bowl was flipped upside down overnight. Something inside taps twice.',
  'A long blonde hair is stretched tight across the front edge like a tripwire.',
  'A nameplate was reversed. Same name on the back, shakier handwriting.',
  'The iron bracket is fever-warm. The plaster around it stays icy.',
  'One wet footprint points back from the edge. Barely bigger than a pea.',
  'A tiny wooden coffin showed up, lined in red lint. Far too hopeful.',
  'A raisin was balanced squarely on the front lip. Defying gravity out of spite.',
  'The dust strip along the back wall has been neatly autographed.',
  'Someone drew a door behind slot twelve. Put a tiny “DO NOT KNOCK” sign.',
  'The kitchen rag vanished and reappeared as a lumpy pillow on slot three.',
  'Chalk tick marks measure the plank in inches straight over the drop.',
  'The underside of the shelf stays warmer than the top. Unsettling.',
  'A missing ankle sock became a dimly lit corridor behind the books.',
  'Every crumb shifted one slot right overnight. Every bowl stayed put.',
  'A ruler in pencil marks climbs the plaster and stops sharply at four inches.',
  'The wall clock ticks twice as fast whenever nobody looks at it.',
  'A single thimble sits at the front edge facing you like a witness chair.',
  'Three corkboard notes were underlined from the bottom in shaky red pencil.',
  'Somebody added up every crumb in pencil, panicked, crossed the total out.',
  'Grey dust in slot nine was raked into a neat little graveyard.',
  'A tarnished teaspoon appeared on the wood. Definitely from a previous tenant.',
  'Slot eleven is inexplicably warm. It has been empty all week.',
  'Someone tapped the bracket once per slot, plus one extra phantom tap.',
  'A bottle cap with a crumb inside wears a nameplate reading “GUEST”.',
  'Two spiders entered the shelf at dusk and signed a lease by midnight.',
  'A matchbox opened itself halfway and let out a polite moth.',
  'The teacup handle faces strictly west this morning. Superstition.',
  'Someone left a tiny black umbrella propped beside the plant pot.',
  'A tiny black ribbon hangs tied across the lamp pull. Nobody died.',
  'Three sewing pins stand in a neat semicircle facing the empty bowl.',
  'The salt shaker moved upstairs to the shelf. Ring of salt around slot two.',
  'A penny was nailed lightly to the edge like a brass doormat.',
  'Someone braided three loose threads into a suspiciously sturdy noose.',
  'A dried leaf was ironed flat between two heavy paperback books.',
  'A small paper boat floats in the water dish. Folded from an old bill.',
  'The light switch flipped on at 3am. Nothing here reaches past your ankle.',
  'A tiny skull-shaped crumb sits untouched on a brass button pedestal.',
  'An old postage stamp serves as a welcome mat in front of slot one.',
  'Something left a polite thank-you note addressed to the silverfish.',
  'A marble rolled end-to-end across the plank, then rolled politely back.',
  'A miniature violin bow was snapped neatly in half beside the dust pile.',
  'A faint silver trail of glitter crosses the plank. Nobody here owns glitter.'
];

/* ================= FORM 4: LIST / MANIFEST =================
   Mundane, mundane, mundane, wrong. Three to five items, never labelled as a joke.
   Rendered with real newlines and read as one object on the corkboard. */
export const LIST_NOTES = [
  'FOUND THIS MORNING, IN A ROW, SORTED BY SIZE:\na button\na tooth\na smaller tooth\na key that fits nothing here\na second key',
  'Swept out from under the shelf:\nthree crumbs\nhalf a leaf\na bead\na tooth\nthe bead again',
  'Left on the wood overnight, in a line, pointing at the door:\na paperclip\na dead moth\na second dead moth\na third, alive',
  'The shelf, counted:\nsix slots to a row\nthree rows\neighteen places\nnineteen things counted',
  'Moved one inch to the left overnight:\nthe bowl\nthe dust\nthe nameplates\nthe shelf',
  'Carried up onto the shelf in the night by something four inches tall:\na bottle cap\na coin\na second coin\na spoon',
  'Damp this morning, in order:\nthe back of the shelf\nthe front of the shelf\nthe wall behind the shelf\nthe inside of the wall',
  'Taken from the kitchen and returned to the kitchen, slightly wrong:\na teaspoon\na cap\na cork\nthe kitchen light, on',
  'Sounds recorded between two and four:\nsomething small walking\nsomething small stopping\nsomething small starting again\nnothing, for eleven minutes',
  'Left on the mat by the door, in size order, facing in:\na screw\na washer\na tooth\na second tooth\nthe screw again',
  'Things that were warm this morning:\nthe wood under the far slot\nthe bracket\nthe wall\nnothing else in the house',
  'Found in the bowl this morning, in order of arrival:\na crumb\na second crumb\na tooth\na note reading "ours"',
  'Reported missing from the shelf overnight:\nthe eraser\na raisin\nthe smell of varnish\nfour inches of the front edge',
  'Weights, in order, as recorded under the shelf:\nthe crumb\nthe raisin\nthe tooth\nyou',
  'Heard through the wall between three and four:\nscratching\nsmall footsteps\nhumming\nyour name, correctly pronounced',
  'Things that have been given names this week:\nthe dust\nthe bracket\nthe crack in the bowl\nthe previous owner',
  'Moved one inch towards the moon overnight:\nthe bowl\nthe crumb\nthe dust\nthe mirror\nnot the shelf',
  'On the care rounds, in order:\nthe cloth\nthe spoon\na crumb\nthe same cloth',
  'Written on the underside of the plank, in one hand:\nslot one, drafty\nslot two, drafty\nslot three, fine\nslot four, taken',
  'Left at the edge overnight, facing out:\na crumb\na coin\na tooth\nthe raisin, again',
  'Read from the corkboard in the night, aloud, slowly:\nthe note about the bowl\nthe note about the dust\nthe note about the moon\nthe note about the reading',
  'Found in the light square this morning:\nwarm wood\na crumb, warm\na coin, warm\nthe cold spot, moved',
  'Left behind by the previous owner, according to the plank:\na spoon\na coin\na name\nthe damp',
  'Counted at four, by something small:\nsix slots\nsix slots\nsix slots\nseven'
];

/* ================= FORM 8: SILENCE / NEGATIVE SPACE =================
   A thing that used to happen has stopped. Never explain it. */
export const SILENCE_NOTES = [
  'Nothing was filed today. The box is where it was and it is no heavier.',
  'The complaint about the bowl has not been raised. The bowl is unchanged.',
  'Nobody moved in the night. The dust along the front is unbroken.',
  'There was no sound at 3am. There has been a sound at 3am since March.',
  'The mark on the wood has not been added to today.',
  'The tally under the shelf has not been added to. It has not been rubbed out either.',
  'No new grievance. The old ones have been left exactly as they were.',
  'Nothing has been carried up onto the shelf tonight. The kitchen is intact.',
  'The humming stopped in the night. The wood has cooled where it was.',
  'No crumbs at the front edge this morning. There have been crumbs at the front edge since March.',
  'The bowl was not pushed off. It is where it was. It has been where it was all day.',
  'The line at the front edge did not form this morning. The edge is just an edge.',
  'The crumb at the front has not been moved today. It has been moved every day since it arrived.',
  'Nothing faced the moon last night. The moon came in anyway and left on its own.',
  'The rounds went past without a single note being filed about the rounds.',
  'Nothing read the notes back last night. The corkboard has been quiet since dark.',
  'The light went on at the usual time and nothing on the shelf turned to look at it.',
  'The edge was not visited in the night. The dust at the front is smooth all the way along.'
];

// The same two forms, about one named pet. These exist so that even a one-pet,
// first-hour shelf can always supply four distinct forms — which is the condition
// that makes the two rotation rules always satisfiable. See engine/loop.js.
export const PET_LIST_NOTES = [
  '{p}, today, in order:\nfacing the wall\nfacing the wall\nfacing the wall\nfacing you',
  'Removed from {p} during cleaning:\ndust\na crumb\na hair, not yours\nmore dust\nthe crumb again',
  '{p} has been counted this week:\nMonday, one\nTuesday, one\nWednesday, one\nThursday, two',
  'Within four inches of {p} this morning:\nthe bowl\na tooth\nits own nameplate, turned round\nnothing else',
  '{p} moved, over one whole day:\nhalf an inch forward\nhalf an inch back\nhalf an inch forward\nand stopped',
  'Things {p} has not forgiven:\nthe wipe\nthe move\nTuesday\nthe wipe',
  'Found under {p} when it was lifted:\na crumb\na bead\nthe shape of {p}, in dust',
  'Things {p} keeps under its nameplate:\na crumb\na second crumb\na hair\nthe eraser\nthe list of these things',
  '{p}, asked what it wanted:\nnothing\nnothing\nnothing\nthe bowl moved one inch to the left',
  'What {p} did while you were out:\nfaced the door\nfaced the door\nate a crumb\nfaced the door\nturned the nameplate to face the door',
  'Marks left by {p} on the shelf this week:\na ring\na print\na smaller print\na groove\nyour initials'
];

// Form 5 about one named pet: no speaker, just the measurement. This is the pool
// that keeps the everyday supply from being all complaints, and it is deliberately
// large because it is drawn from constantly.
export const FOUND_PET_LINES = [
  'There is a ring on the wood where {p} sits. It is not drying.',
  '{p} is one inch further forward than it was this morning.',
  'The dust around {p} has a clean edge exactly the shape of {p}.',
  'Something under {p} has been pressed flat into the grain.',
  '{p} weighs about as much as a wet teabag and has left a dent.',
  'The nameplate in front of {p} has been turned to face {p}.',
  '{p} has not slept. The wood under it is warm all the way through.',
  'There are four marks along the front edge at {p}’s height.',
  '{p} is in the exact center of its slot, to the inch.',
  'The varnish in front of {p} has gone matte. Nowhere else has.',
  '{p} has worn the corner of its slot round.',
  'Something four inches long has been dragged past {p} and back.',
  'The gap between {p} and the next thing along has closed by half an inch.',
  '{p} is warm on one side only, and it is not the side facing the room.',
  'There is a warm patch the exact shape of {p} one slot to the left of {p}.',
  'There is a small pile of dust in front of {p}. It has been swept there, from the whole slot.',
  'The varnish under {p} has worn through to the wood. {p} has not moved in a week.',
  '{p} is at the front edge with its feet over the side. The drop is four feet.',
  'There are two sets of {p}’s prints on the wood, going the same way, one inch apart.',
  'There is a crumb in front of {p}, in the exact centre of the slot, with the dust cleared round it.',
  '{p} has worn the slot number smooth. The number is still there. It is just softer.',
  'The light lands on {p} for an hour a day. {p} has moved to where it will land tomorrow.',
  'There is a small dark ring on the plank where {p} sits, and a fainter one one inch to the left.',
  '{p} is facing where the moon was last night. It is the afternoon.',
  'The dust in front of {p} has been swept into a line pointing at the edge.',
  '{p} is half an inch nearer the front of its slot than the last note said.',
  'Something four inches tall has drawn round {p} in the dust, and {p} has stepped out of the drawing.'
];

export const PET_SILENCE_LINES = [
  '{p} has not complained today. It complained yesterday, and the day before.',
  'Nothing from {p}. Its slot is exactly as you left it.',
  '{p} has stopped facing the wall and has not mentioned stopping.',
  '{p} did not come to the front when you came in. It has come to the front every day.',
  'The mark {p} leaves has not got any bigger since Tuesday.',
  '{p} has not asked for anything since the weather changed.',
  '{p} has not moved the bowl today. The bowl has been moved every day.',
  '{p} did not go to the back of its slot when the cloth came out. It has always gone to the back.',
  'No tally under {p} tonight. The pencil is where it was left.',
  '{p} has not turned round to check whether you are watching. Not once.'
];

export const EMPTY_SHELF_NOTES = [
  'The shelf is empty and somehow still judging you.',
  'Nothing lives here. The dust has opinions anyway.',
  'Empty. The wood creaked once, unprompted.',
  'Eighteen slots, six to a row, and the dust is even across all of them.',
  'Nothing on the shelf. There is a warm patch in slot one.',
  'The shelf is bare. Something has been leaning on it.',
  'Eighteen slots and nothing in any of them. The bracket ticks as it cools.',
  'Nothing on the shelf. A raisin has been left in slot four anyway.',
  'Empty. Something has swept it, and the sweeping went over the edge.',
  'The shelf is bare. The nameplates are still up. They are blank on both sides.'
];

/* ================= STATE-AWARE TEMPLATES =================
   These are the point of lever 3: the game already knows all of this and has never
   once said so. Every {sub} here is read from the save file by engine/loop.js and
   every pool's permitted subs are declared in TEMPLATE_SUBS below, so a template
   can never reach the corkboard with a placeholder its slot cannot fill. */

// {fav} = the pet you go to first most often. {favN} = how many of your last {tot}
// visits started with it. {selfN} = this pet's own count. Real numbers, always.
export const FAVOURITE_LINES = [
  '{p} has the feeding order. Of your last {tot} visits you went to {fav} first {favN} of them.',
  '{p} has drawn a chart of it. The chart is on the back of last week’s chart, in a steadier hand.',
  'You went to {fav} first again. {p} was four inches away and facing you.',
  '{p} has {selfN} of your last {tot}. It has stopped rounding up.',
  '{fav} has been gone to first {favN} times. {p} has begun standing nearer the front of its slot.',
  '{p} knows the order. It has known the order for {tot} visits.',
  '{fav} was first again. {p} watched from the front of its slot, then went to the back.',
  'Of your last {tot} visits, {favN} began at {fav}. {p} has the figures in pencil, under the shelf.',
  '{p} has drawn a line on the wood between its slot and {fav}’s. The line is very straight.',
  '{p} keeps a tally of {fav}. It stands at {favN}. It is kept where {fav} can see it.'
];

// {h} = whole hours since the last visit ended.
export const ABSENCE_LINES = [
  'Nobody counted the {h} hours. There is a tally under the shelf. Nobody counted.',
  '{h} hours. The dust has settled into the shape of everything.',
  'You were gone {h} hours. Everything is where it was, including the dust.',
  '{h} hours of nothing to do and no way to stop. They got through it.',
  '{p} faced the door for {h} hours. Its feet have marked the wood.',
  'Somebody worked out what {h} hours is, in inches, at the speed they walk.',
  '{h} hours. {p} sat at the front for the first of them and at the back for the rest.',
  'The dust settled over {h} hours. {p} has a line of it along the top, undisturbed.',
  '{h} hours. The bowls were checked hourly. The bowls were empty hourly.',
  '{p} spent {h} hours facing the door. Turning back round took another ten minutes.',
  '{h} hours. {p} has worn a small dip in the wood at the front of its slot.'
];

// {d} = consecutive check-in day count.
export const STREAK_LINES = [
  'Day {d}. Attendance is kept in a book with two columns. You are in the shorter one.',
  'Day {d}, and you have opened this on every one of them. Nothing here left.',
  'Day {d}. One of them was already facing the door when you came in.',
  'The dust along the front edge has stopped settling. Day {d}.',
  'Day {d}. They have started expecting you. That costs them nothing.',
  'Somewhere under this shelf, day {d} is being written down in pencil.',
  'Back. Day {d}. The shelf keeps better records than you do.',
  'Day {d} straight. That is longer than the tooth has been on the floor.',
  'Day {d}. Nobody said anything. Two of them moved to the front of their slots.',
  'The warm patch at the far end is yours now, apparently. Day {d}.',
  'Day {d}. The wood by the door end is worn where they wait.',
  'Day {d}, and every one of them has been four inches from where you left it.',
  'Day {d}. The dust in front of each slot has a gap in it, at foot level, facing the door.',
  'Day {d}. The bowls were lined up before you arrived. They were not lined up last night.',
  'Day {d}. A bottle cap has been set at the front, facing the door. It is a chair. It is yours.',
  'Day {d}. The warm patch by the door end has moved one inch nearer the door.',
  'Day {d}. The tally under the shelf has been kept in the same hand since day one. It has not shaken.'
];

// {old} = the name it had before. {days} = how long it had it.
export const RENAME_LINES = [
  '{p} answered to {old} for {days} days. It answered to {p} within the hour.',
  'The nameplate still says {old} underneath. {p} has not scratched it off.',
  '{p} has been {p} for less than a day and has already corrected somebody.',
  'Something under the shelf is still written {old}. It has not been amended.',
  '{p} kept the old one. It is four inches long and folded twice.',
  '{p} has written {old} on the underside of the shelf. Small. In case.',
  'Somebody called {p} {old} this morning, from the far end of the shelf. {p} went.',
  '{old} is still scratched into the back of the slot, at four inches. {p} sits in front of it.',
  '{p} was {old} for {days} days. It still turns round for both. It turns round faster for {old}.'
];

// {gone} = a rehomed pet's name. {goneD} = days since. {slot} = the slot it had.
// state.gone is never pruned, so these keep firing forever, at a thinning rate.
export const GONE_LINES = [
  'Slot {slot} has been empty {goneD} days. The dust in that square is deeper than anywhere else.',
  'The register still lists {gone}. Nothing here can strike a name.',
  'Nothing has been put in slot {slot}. It has been {goneD} days and there are seventeen others.',
  '{gone} has been gone {goneD} days. The mark on the wood has not lifted.',
  'Something is still leaving room for {gone}. Four inches of it, in slot {slot}.',
  'The nameplate for slot {slot} was never taken down.',
  'A crumb has been left in slot {slot} every morning for {goneD} days. It is gone by night.',
  'The dust in slot {slot} has been kept clear. Not by you.',
  '{gone}’s bowl is still in slot {slot}, facing out. It has been washed.',
  'Slot {slot} has been walked round for {goneD} days. Nothing here walks through it.',
  'Something says goodnight to slot {slot}. It has said it {goneD} nights running.'
];

// Grid and adjacency. {a}/{b} are two named pets, {c} the one physically between
// them, {slot}/{i}/{j} are real slot indices.
export const GRID_LINES = [
  '{a} and {b} have divided the shelf. The line runs through {c}.',
  '{a} moved one inch toward {b} at 3am and has not moved since. {b} was awake for all of it.',
  '{p} has chosen the worst slot on the shelf. {free} better ones were free.',
  'You moved {p} from slot {i} to slot {j}. {p} has written a seating clause and dated it yesterday.',
  '{p} has been in slot {home} since it arrived and has worn a shape into the wood.',
  '{a} has moved half an inch toward {b}. That took an afternoon.',
  '{p} will not use the whole slot. It is using the front two inches of it.',
  '{a} and {b} are two slots apart and have been getting closer all week.',
  'Slot {slot} is the coldest square on the shelf. {p} has not asked to be moved.',
  '{p} moved from slot {i} to slot {j} and has faced slot {i} ever since.',
  '{a} and {b} are two slots apart. {c} is between them and has not been asked.',
  '{p} moved from slot {i} to slot {j}. There is a trail in the dust from {j} back to {i}.',
  'There are {free} empty slots. {p} has chosen to stand on the line between two full ones.',
  '{a} and {b} have both moved one inch away from {c}. {c} has not moved.',
  'Slot {slot} has the deepest groove on the shelf. {p} turns round in it a great deal.',
  'The varnish in slot {home} has worn away in the shape of {p}. It has never sat anywhere else.'
];

// {g} = this pet's grudges. {G} = the shelf total. Both straight off the save.
export const GRUDGE_COUNT_LINES = [
  '{p} has forgiven you {g} times since Tuesday, out loud, at even intervals.',
  '{p} has stopped keeping score. It went over it {g} times tonight.',
  'The shelf is at {G}. {p} accounts for {g} of that and would like the credit.',
  '{p} is at {g}. It has never once said the number out loud and it has never been wrong.',
  '{g} entries, all in the same hand, all the same size.',
  '{p} is at {g}. The figure is on the underside of the shelf in a hand that does not shake.',
  'The shelf total is {G}. {p} wrote it on the wall at four inches and underlined it.',
  '{p} has counted to {g} tonight, aloud, slowly, once.',
  '{G} across the shelf. {p} has the ledger, the pencil, and no use for the eraser.'
];

// {best} = pet.bestFuss, the longest run of consecutive fusses. It goes up.
export const RECORD_LINES = [
  'Sat through the whole thing. The record is {best} in a row and it stands.',
  'Let you fuss it {best} times in a row once, on a {bestDay}. It has not beaten that.',
  'New record. {best} in a row. It has not mentioned it and it has not moved.',
  'The record is {best} in a row, set on a {bestDay}.',
  '{best} in a row is the record. Tonight was not the night.',
  'Permitted {best} in a row once, on a {bestDay}. It has not permitted that since.',
  'The record stands at {best}. It was set on a {bestDay} and it has come up since.',
  '{best} in a row, on a {bestDay}. The wood went warm that day and it still goes to that spot.',
  'Held still for {best} in a row on a {bestDay}. It was not easy and it was not mentioned.'
];

// 4b, the Briefing. One integer, delivered by something that was not there for any
// of it. Fires as the first note from a pet that arrived while the shelf was deep.
export const BRIEFING_LINES = [
  '{p}: Hello. I’ve been briefed. You’re at {G}.',
  '{p} arrived, was shown the shelf, and asked whether {G} was the current figure.',
  '{p} has been here an hour and already knows the number. The number is {G}.',
  '{p} was on the shelf four minutes before somebody told it the number. The number is {G}.',
  '{p}: They said you were at {G}. I said that seemed high. They said wait.',
  '{p} was handed a folded piece of paper on its way in. It says {G}. It has kept it.',
  '{p}: Hello. Nobody had to tell me. It is written on the wall at my height. {G}.'
];

// 4a, after Item 4 is struck. This pet is barred from forms 6 and 7 forever; these
// are the whole of what it has to say about it, which is the joke.
export const STRUCK_LINES = [
  '{p} said good morning at the usual time and went back to what it was doing.',
  '{p} has not raised the matter in {strk} days. It has had every opportunity.',
  '{p} is polite now. It asks nothing and it files nothing.',
  '{p} moved aside for you. It has started doing that.',
  'Nothing from {p}. Nothing yesterday either.',
  '{p} has said good morning {strk} days running, at the same time, to the minute, and nothing after.',
  '{p} ate what it was given and put the bowl back where the bowl goes.',
  '{p} is at the front of its slot. It is not waiting for anything. It is just at the front.',
  'The tally under {p}’s slot has not been added to in {strk} days. The pencil is still there.'
];

/* ================= FORM 7: DIRECT ADDRESS =================
   The creature turns round. Rare on purpose — never twice in a session. */
export const DIRECT_LINES = [
  'You are four hundred times its size and it has never once acted as though that mattered.',
  '{p} has turned round and is looking at you. It is not doing anything else.',
  '{p} knows which hand you use. It has been sitting on that side.',
  'You are on day {d} of this. It has been here for every one of them.',
  '{p} would like to ask you about {gone}. Not tonight.',
  '{p} has stopped and is waiting for you to put the thing down.',
  'It is four inches tall, it cannot reach the light switch, and it is waiting up for you.',
  '{p} has come to the front edge and is looking up at you. You are a long way up.',
  'It is day {d}. {p} has counted them all and is looking at you as if you had too.',
  '{p} has {gone}’s nameplate. It is holding it up so you can read it from there.',
  '{p} has put down what it was holding and is waiting for you to sit down.',
  'You have the cloth in your hand. {p} has seen the cloth. {p} has not moved.',
  '{p} has read the note about itself and is looking at you over the top of it.',
  '{p} has come to the edge, looked down, looked up, and stayed looking up. At you.',
  'Day {d}. {p} is at the front of its slot with the crumb held out. It is for you.',
  '{p} has kept {gone}’s crumb. It is holding it out to you now.',
  'Day {d}. {p} has turned round and is waiting for you to say the number.',
  '{p} has pushed the crumb to the front of the slot, towards you, and stepped back from it.',
  '{p} is four inches from the edge and looking at you as if you were the one near it.'
];

/* ================= FORM 6: FILLED-IN DOCUMENTS =================
   Bureaucracy applied to a crumb. Max one per batch, ever. The numbers in them are
   real: {mtg} is how many times the shelf has convened, {carr} how many times Item 4
   has been carried forward, {food}/{fuss}/{clean} the actual care counts. */
export const MINUTES_DOCS = [
  'MINUTES OF THE SHELF: MEETING {mtg}\nItem 1. The bowl. Unresolved.\nItem 2. Slot {slot}. Deferred.\nItem 3. {a} says it said "after you." {b} says it heard "if you must."\nItem 4. You.\nCarried forward {carr} times.',
  'MINUTES: MEETING {mtg}\nItem 1. The dust. Noted.\nItem 2. The gap in the middle of the shelf. Left as is.\nItem 3. Whether anything here ends. Tabled again.\nItem 4. You.\nCarried forward {carr} times.',
  'MINUTES: MEETING {mtg}, HELD UNDER THE SHELF\nPresent: {a}, {b}.\nItem 1. The bowl.\nItem 2. Slot {slot}, and who is nearer the front of it.\nItem 3. The tooth.\nItem 4. You. Carried forward {carr} times.',
  'MINUTES, MEETING {mtg}\nPresent: {a}, {b}, the dust.\nItem 1. The crack in the bowl. Widening.\nItem 2. Slot {slot}. {a} says it is drafty. {b} says {a} is drafty.\nItem 4. You.\nCarried forward {carr} times.',
  'MINUTES OF THE SHELF, MEETING {mtg}\nItem 1. The raisin. {a} moved that it be eaten. {b} moved that it be kept. Kept.\nItem 2. Slot {slot}. Cold. Noted again.\nItem 3. The noise at 3am. {b} denies it.\nItem 4. You.\nCarried forward {carr} times.'
];

export const SOLO_MINUTES_DOCS = [
  'MINUTES: MEETING {mtg}\nPresent: {p}.\nApologies: none received.\nItem 1. The bowl. Unresolved.\nItem 2. Slot {slot}. Unresolved.\nItem 3. You. Carried forward {carr} times.',
  'MINUTES: MEETING {mtg}\nHeld at 3am. Attendance one. Quorum reached.\nItem 1. The dust.\nItem 2. You.\nCarried forward {carr} times.',
  'MINUTES, MEETING {mtg}\nPresent: {p}. Also the bowl.\nItem 1. The bowl. Empty. Present.\nItem 2. Slot {slot}. Drafty on the left.\nItem 3. You.\nCarried forward {carr} times.\nMeeting closed. Nobody left.',
  'MINUTES, MEETING {mtg}, HELD IN SLOT {slot}\nPresent: {p}.\nItem 1. The crumb. Eaten during the reading of Item 1.\nItem 2. You.\nCarried forward {carr} times. Seconded by the bowl.'
];

export const CARE_RECORD_DOCS = [
  'CARE RECORD: {p}\nFed {food}. Fussed {fuss}. Cleaned {clean}.\nGone to first: {selfN} of your last {tot} visits.\nThe record is not in your handwriting.',
  'CARE RECORD: {p}\nFed {food}.\nFussed {fuss}.\nCleaned {clean}.\nFirst: {selfN}.\nKept under the shelf, at four inches, in pencil.',
  'CARE RECORD, {p}\nFed {food}. Fussed {fuss}. Cleaned {clean}.\nGone to first: {selfN} of {tot}.\nThe figures are correct. {p} checked them against yours.\nYou do not keep figures.',
  'CARE RECORD, {p}, SECOND COPY\nFed {food}.\nFussed {fuss}.\nCleaned {clean}.\nFirst: {selfN} of your last {tot}.\nThe first copy is where you will find it.'
];

export const ROTA_DOCS = [
  'CHORE CHART: WHILE YOU WERE OUT\nFeeding: covered.\nFussing: covered.\nCleaning: covered.\nHours worked: {h}. Complaints: none.\nThe chore chart is four inches long and your name is at the bottom.',
  'CHORE CHART: {h} HOURS\nMonday to Sunday, and an eighth column headed AFTER.\nEvery box ticked.\nThe ticks are all the same size.\nNobody has said what the eighth column is for.',
  'CHORE CHART, {h} HOURS, WHILE YOU WERE OUT\nDoor: watched.\nBowl: watched.\nDust: counted.\nYou: expected.\nEvery hour initialled in the same hand.\nThe last column is headed BACK. It is empty.',
  'CHORE CHART, COVERING {h} HOURS\nFront edge: manned.\nBack wall: leaned on.\nThe crumb: guarded.\nThe door: faced.\nSigned at four inches. Countersigned at four inches.'
];

// 4a's payoff. Fires once per pet, at grudge stage 3, and then that pet goes quiet.
export const STRIKE_DOCS = [
  'ITEM 4: ANY OTHER BUSINESS\nCarried forward from meetings 1 to {mtg}.\nMoved that the matter be closed. Seconded by {b}.\nItem 4 has been struck from all future agendas.',
  'ITEM 4: ANY OTHER BUSINESS\nCarried forward from meetings 1 to {mtg}.\nMoved, by {p}, that the matter be closed.\nItem 4 has been struck from all future agendas.',
  'ITEM 4, ANY OTHER BUSINESS\nRaised at meeting 1. Carried to meeting {mtg}.\n{p} moved that the matter be closed. {b} seconded without looking up.\nStruck. The pencil has been put away.',
  'ITEM 4, MEETING {mtg}\nMoved by {p}. Seconded by {b}.\nThat the matter be closed and the page turned.\nCarried. The page has been turned. It was the last page.'
];

/* Which substitutions each state-aware pool is allowed to use. engine/loop.js must
   supply every one of these before it draws from the pool, and test/comedy.test.mjs
   fails the build if a template reaches for a sub its slot cannot provide. */

/* ================= THE ROUNDS =================
   Top everyone up in one pass. ROUNDS_NOTES is rendered raw; ROUNDS_NAMED needs the
   first and last resident by slot order and the count, supplied by engine/care.js. */
export const ROUNDS_NOTES = [
  "You did the rounds. They can all tell it was the rounds.",
  "Everyone was seen to. Nobody was seen.",
  "You went down the line. They noticed the order.",
  "The rounds took forty seconds. Several of them have timed it.",
  "Everyone got the same amount. Everyone has measured it against the others'.",
  "You did the rounds with one hand. They noticed the other hand.",
  "The rounds were done in silence. The silence has been logged as a tone.",
  "Everyone fed, fussed and wiped in one pass. Like a car wash. They have said car wash.",
  "The rounds were done left to right. The right side has views about that.",
  "You went down the line like a meter reader. Somebody has asked for the bill.",
  "The rounds happened. A chore chart has been amended in a very small hand.",
  "Everyone was topped up. Nobody was asked how they were.",
  "You did the rounds. The dust was done too. The dust says thank you. Nobody else does.",
  "The rounds were brisk. Two of the residents have requested a slower option.",
  "The rounds were done at arm's length. The arm has been noted.",
  "Everyone got a turn. The word turn is being disputed.",
  "You went along the shelf like somebody checking tyres. One of the tyres has complained.",
  "The rounds were completed. A small sign has gone up reading MINIMUM.",
  "The rounds were done from memory. The memory missed a spot. The spot has a name.",
  "Everyone was handled. That is the word they are using. Handled.",
  "You did the rounds. The candle got a wipe too. The candle did not need one.",
  "The rounds were counted by the resident at the end. It came to the same number as last time. It has written it down anyway.",
  "You did the rounds. The crumbs have been moved to the front of each slot for the next ones.",
  "The rounds went the wrong way along the shelf. The far end has noted the change of direction.",
  "You did the rounds with the cloth from the kitchen. The kitchen has been discussed.",
  "The rounds were done. The dust was not. The dust has drawn up a chore chart of its own."
];

export const ROUNDS_NAMED = [
  "{first} was done first again. {last} was done last again. {last} has the dates.",
  "You started with {first} and finished with {last}. {last} knows the exact minute.",
  "{last} was last on the rounds. {last} says last is a position, not a place.",
  "{first} got the fresh hand. {last} got the same hand, later. The hand was noted.",
  "The rounds went {first} to {last}. {n} stops. {n} opinions about the route.",
  "{last} watched the rounds come down the shelf for the whole of the rounds.",
  "{first} was done first and has been insufferable about it to {last}.",
  "You did {n} of them in a row. {last} counted {n}. {last} is checking the count."
];

export const ROUNDS_TOASTS = [
  "Rounds done. Nobody feels special.",
  "Everyone fed. Everyone unimpressed.",
  "Efficient. They hated it.",
  "Rounds done. A chore chart has been updated.",
  "Everyone topped up. Nobody thanked.",
  "Done. They noticed the order.",
  "The rounds. Like a meter reader.",
  "Rounds done in silence. Logged.",
  "Everyone got the same. Everyone measured.",
  "Brisk. Two requested a slower option.",
  "Done. The dust says thank you.",
  "Rounds done. Handled, they call it.",
  "Everyone seen to. Nobody seen.",
  "Rounds done. One of them timed it.",
  "Done, left to right. The right side objects.",
  "Rounds done. The word turn is disputed.",
  "All topped up. The candle got wiped too.",
  "Rounds done. Somebody wants the bill.",
  "Everyone handled. At arm's length.",
  "Rounds done. MINIMUM, says a small sign.",
  "Rounds done. Somebody is drafting a complaint in blood. Their own. Mostly.",
  "Everyone fed. The one at the end asked if you were in a hurry to get somewhere. Like a funeral.",
  "Rounds done. They rated you. The ratings are on a small headstone.",
  "Done. Somebody says you do the rounds like an undertaker measures people.",
  "Rounds done. A tiny voice asked for the manager. The manager is you. It knows."
];

/* ================= A PET AND A PROP =================
   One resident, one nearby piece of furniture. {p} is the pet and {q} the prop's display
   name from content/props.js (subsFor resolves a prop kind to its name). Not yet drawn
   by the engine; declared in TEMPLATE_SUBS so the content test holds it to its subs. */
export const PROP_EYE_LINES = [
  '{p} has been eyeing the {q}. The {q} has noticed.',
  '{p} has moved one inch closer to the {q} every night this week. The {q} has not moved.',
  '{p} sat facing the {q} all afternoon. The {q} did not blink first.',
  '{p} has licked the {q}. Reports that the {q} tastes of the previous owner.',
  '{p} has been measuring the {q} with its eyes. The {q} is bigger than {p}. Everything is.',
  '{p} leaned on the {q} for an hour and then denied knowing the {q}.',
  '{p} has drawn the {q} in the dust, to scale, and is standing on the drawing.',
  '{p} says the {q} moved in the night. The {q} is where the {q} was. {p} is not.',
  '{p} has started saying good morning to the {q} before the rest of the shelf.',
  '{p} has put a crumb in front of the {q}. It is an offering. The {q} has not eaten it.',
  '{p} has been standing between the {q} and the edge since Tuesday, facing the {q}.',
  'The {q} has a print on it at four inches. {p} was the only thing nearby, and {p} has gone quiet.'
];

export const TEMPLATE_SUBS = {
  ROUNDS_NAMED: ['first', 'last', 'n'],
  PROP_EYE_LINES: ['p', 'q'],
  NEIGHBOR_COMPLAINTS: ['n'],
  PET_LIST_NOTES: ['p'],
  PET_SILENCE_LINES: ['p'],
  FAVOURITE_LINES: ['p', 'fav', 'favN', 'selfN', 'tot'],
  ABSENCE_LINES: ['p', 'h'],
  STREAK_LINES: ['d'],
  RENAME_LINES: ['p', 'old', 'days'],
  GONE_LINES: ['gone', 'goneD', 'slot'],
  GRID_LINES: ['p', 'a', 'b', 'c', 'slot', 'home', 'free', 'i', 'j'],
  FOUND_PET_LINES: ['p'],
  GRUDGE_COUNT_LINES: ['p', 'g', 'G'],
  RECORD_LINES: ['best', 'bestDay'],
  BRIEFING_LINES: ['p', 'G'],
  STRUCK_LINES: ['p', 'strk'],
  DIRECT_LINES: ['p', 'd', 'gone'],
  MINUTES_DOCS: ['mtg', 'carr', 'slot', 'a', 'b'],
  SOLO_MINUTES_DOCS: ['mtg', 'carr', 'slot', 'p'],
  CARE_RECORD_DOCS: ['p', 'food', 'fuss', 'clean', 'selfN', 'tot'],
  ROTA_DOCS: ['h'],
  STRIKE_DOCS: ['mtg', 'p', 'b']
};

/* ================= NAMING + BIO ================= */
export const FALLBACK_NAMES = [
  'Absalom', 'Agatha', 'Albie', 'Algernon', 'Ambrose', 'Amos', 'Annabel', 'Ansel',
  'Arabella', 'Archibald', 'Artemisia', 'Asa', 'Aster', 'Augusta', 'Aurelia', 'Avis',
  'Balthazar', 'Barnaby', 'Basil', 'Beatrix', 'Bela', 'Belladonna', 'Benedict', 'Bertram',
  'Bessie', 'Betony', 'Blanche', 'Blythe', 'Bram', 'Bramwell', 'Briar', 'Briony',
  'Cadmus', 'Calla', 'Carmilla', 'Caspar', 'Cassius', 'Cecily', 'Claribel', 'Claude',
  'Clementine', 'Clove', 'Constance', 'Corbin', 'Cordelia', 'Cornelius', 'Cressida', 'Cyril',
  'Dahlia', 'Damaris', 'Dante', 'Daphne', 'Della', 'Desdemona', 'Dexter', 'Digby',
  'Dolores', 'Dorcas', 'Dorian', 'Drusilla', 'Edgar', 'Edith', 'Edmund', 'Edwin',
  'Effie', 'Eldon', 'Eleanor', 'Elspeth', 'Elvira', 'Emery', 'Enoch', 'Ernest',
  'Esme', 'Esther', 'Ethel', 'Eudora', 'Eugenia', 'Euphemia', 'Evander', 'Evelyn',
  'Felix', 'Fenwick', 'Fern', 'Florence', 'Florent', 'Flossie', 'Francis', 'Gideon',
  'Gilly', 'Gladys', 'Godfrey', 'Greta', 'Griffin', 'Hattie', 'Hazel', 'Hester',
  'Horace', 'Hugo', 'Hyacinth', 'Ida', 'Imogen', 'Inky', 'Iris', 'Isidore',
  'Ivor', 'Jasper', 'Jemima', 'Jethro', 'Josephine', 'Josiah', 'Juniper', 'Lenore',
  'Leopold', 'Lilith', 'Lionel', 'Lottie', 'Lovelace', 'Lucian', 'Lucretia', 'Lydia',
  'Lysander', 'Mab', 'Maud', 'Melvin', 'Mercy', 'Minerva', 'Mirabel', 'Miriam',
  'Mordecai', 'Morgana', 'Morwenna', 'Myrtle', 'Nell', 'Nettle', 'Neville', 'Nigel',
  'Nim', 'Nox', 'Octavia', 'Olive', 'Opal', 'Orson', 'Otis', 'Ottilie',
  'Perdita', 'Percy', 'Peregrine', 'Petra', 'Phineas', 'Poe', 'Poppy', 'Primrose',
  'Prudence', 'Quentin', 'Rasmus', 'Remy', 'Rook', 'Rosamund', 'Rowena', 'Rue',
  'Salem', 'Selma', 'Silas', 'Simeon', 'Solomon', 'Sybil', 'Sylvie', 'Tabitha',
  'Thaddeus', 'Tobias', 'Ursula', 'Valentine', 'Vera', 'Victor', 'Violet', 'Virgil',
  'Waldo', 'Walter', 'Wilfred', 'Winifred', 'Wolfgang', 'Wren', 'Zachariah', 'Zella',
  'Alaric', 'Agnes', 'Barnabas', 'Beryl', 'Claudette', 'Dottie', 'Evangeline', 'Fable',
  'Batsy', 'Bixby', 'Blight', 'Bramble', 'Bristle', 'Clatter', 'Cobweb', 'Cricket',
  'Crook', 'Crow', 'Crumb', 'Dredge', 'Dustwick', 'Fen', 'Fester', 'Flinch',
  'Gallows', 'Gloomby', 'Gnash', 'Gossamer', 'Graves', 'Grimble', 'Griselda', 'Hemlock',
  'Hettie', 'Hex', 'Hush', 'Iggy', 'Jinx', 'Knell', 'Lace', 'Lark',
  'Lurchkin', 'Marrow', 'Merle', 'Mildew', 'Mim', 'Minnie', 'Morrow', 'Mort',
  'Moss', 'Moth', 'Mumble', 'Murk', 'Nightshade', 'Nix', 'Nyx', 'Oddwick',
  'Patch', 'Peep', 'Penance', 'Pipkin', 'Pook', 'Puck', 'Quill', 'Rattle',
  'Scamp', 'Scratch', 'Snaggle', 'Soot', 'Stitch', 'Thorn', 'Twitch', 'Wick'
];

// A full circuit of the list before repeating a suggestion. Keep the preview
// and both adoption paths in agreement even if the name was left blank.
export function suggestName(seed, residents = [], turn = 0) {
  const taken = new Set(residents.map(p => p?.name?.trim().toLowerCase()));
  const pool = FALLBACK_NAMES.filter(n => !taken.has(n.toLowerCase()));
  const choices = pool.length ? pool : FALLBACK_NAMES;
  const start = (seed >>> 0) % choices.length;
  return choices[(start + turn) % choices.length];
}

export const ORIGINS = [
  'Found at a yard sale in a town nobody names.',
  'Arrived in a box marked "do not".',
  'Traded for half a sandwich.',
  'Was in the walls. Now it is not.',
  'Came free with something else. That something is gone.',
  'Left on a porch. Not this porch.',
  'Won in a bet nobody remembers making.',
  'Was already here when you moved in.',
  'Rescued, allegedly.',
  'Fell out of a coat pocket. Not yours.',
  'Dug up, cleaned off, mostly.',
  'Returned to the store twice. Came back anyway.',
  'Inherited. The will was oddly specific about it.',
  'Found in a storage unit with the light still on.',
  'A gift from someone who moved away shortly afterward.',
  'Delivered to the wrong address. Kept anyway.',
  'Followed you home on foot. It has very small feet.',
  'Bought at a yard sale to keep it away from the other bidder.',
  'Appeared during a power outage and has never explained the timing.',
  'Purchased "as is." As is turned out to be a lot.',
  'Was in the mailbox with no note and no stamp.',
  'Emerged from a box marked FRAGILE. Was not fragile.',
  'Traded away once. Traded back at a loss.',
  'Found under the porch, mid-argument with something unseen.',
  'Came with the apartment. The lease did not mention it.',
  'Salvaged from a dumpster behind somewhere that closed suddenly.',
  'Handed over by a stranger who seemed relieved to be rid of it.',
  'Turned up at the door during a storm and never left.',
  'Bought at an estate sale, from a room the family would not enter.',
  'Came out of a wall during renovations. Renovations stopped.',
  'Was the only thing left in the house when the house was cleared.',
  'Arrived in a hamper addressed to a previous tenant.',
  'Pulled out of a river. Was completely dry.',
  'Bid on by mistake. Won by a wide margin.',
  'Left behind by a lodger who paid three months up front and never came back.',
  'Came in a jar of buttons. Was not a button.',
  'Left in a church porch with a note that read "sorry".',
  'Found in the lining of a coat at a charity shop. The coat was a bargain.',
  'Was under the previous tenant’s bed. The previous tenant was not.',
  'Posted second class in an envelope. Arrived slightly bent.',
  'Came out of the plughole on a Sunday and has been dry ever since.',
  'Was in the box of Christmas things. It is not a Christmas thing.',
  'Bought from a man at a flea market who kept looking behind him.',
  'Found at the bottom of a bag of compost. It had not been planted.',
  'Arrived in the post addressed to "the occupier". You are the occupier.',
  'Fell out of the loft hatch the first time the loft hatch was opened.',
  'Found wedged behind the radiator. Was warm. Has stayed roughly that temperature.',
  'Taken from a skip. The skip was full of things that looked like it.',
  'Was a raffle prize. The raffle was for a roof that never got built.'
];

export const HABITS = [
  'Keeps its own hours.',
  'Answers to its name roughly half the time.',
  'Not for sale. It has made that clear.',
  'Prefers the left side of everything.',
  'Does not photograph well and knows it.',
  'Has strong opinions about the curtains.',
  'Sits where it likes, which is where you were.',
  'Will not be rushed, hurried, or reasoned with.',
  'Holds grudges longer than it has been alive.',
  'Sleeps facing the door.',
  'Does not like being counted.',
  'Has never once been where you left it.',
  'Counts things. Has never announced a total.',
  'Naps in fifteen-minute increments, on the hour, without fail.',
  'Has never said thank you and has all the time it needs not to.',
  'Keeps something under the shelf and checks on it nightly.',
  'Refuses all beverages except the one you are drinking.',
  'Insists on the last word, even when there is no argument.',
  'Has a designated sulking corner. It is two inches across.',
  'Will not enter a room second.',
  'Knows when it is going to rain and sulks in advance.',
  'Only eats in front of an audience.',
  'Maintains a private feud with the vacuum cleaner.',
  'Sits in the exact center of any surface offered to it.',
  'Waits until you are almost asleep to start moving around.',
  'Has never been seen entering or leaving a room, only being in one.',
  'Considers eye contact a negotiation.',
  'Faces the wall when it thinks. It thinks a great deal.',
  'Collects the small teeth and keeps them in size order.',
  'Moves one inch to the left every night and back every morning.',
  'Will not sit in a slot with an even number.',
  'Sleeps in the bowl. Eats beside it. Will not be told the two are the wrong way round.',
  'Taps the shelf twice before it sits, every time, to check it is still there.',
  'Keeps a raisin. It is not for eating. It has been the same raisin for months.',
  'Licks the varnish when it is nervous. It is nervous a great deal.',
  'Will only be picked up with the left hand.',
  'Knows the exact minute the sun leaves its slot and is elsewhere by then.',
  'Warms one spot on the wood and moves to a cold one, to have two.',
  'Counts the screws in the bracket most nights. Has been getting a different number.',
  'Rearranges the dust when it is upset. It has an eye for it.',
  'Sleeps in the exact shape of whatever slot it is put in.'
];

export const CLOSERS = [
  'Good luck.',
  'It has been very patient with you.',
  'Do not leave food out.',
  'Loved, technically.',
  'Ask it nothing after dark.',
  'Warranty void.',
  'Handle with mild suspicion.',
  'No refunds. It checked.',
  'Keep it away from the good curtains.',
  'It knows where you sleep. That is probably fine.',
  'It is watching you read this.',
  'Feed it on schedule. It is keeping track.',
  'You agreed to this. There are witnesses.',
  'It does not forgive. It archives.',
  'Batteries not included. There are no batteries.',
  'Terms and conditions apply, mostly to you.',
  'It has already decided how this ends.',
  'Store away from open flame and open arguments.',
  'This is now permanent. Congratulations, probably.',
  'Previous owners are not available for comment.',
  'Do not apologize to it. It will take that as an admission.',
  'It sleeps. That is the good news.',
  'It will outlast the shelf. The shelf is oak.',
  'It cannot die. It has looked into it.',
  'It has met the previous owner. It does not go on about it.',
  'Keep it out of the good bowl.',
  'It is four inches tall. That is not the problem.',
  'There is a noise at 3am. You will get used to it.',
  'Do not move it. It will move back, slowly, while you watch.',
  'The dust is part of it now. Leave the dust.',
  'It was here before the shelf. It stood on the bracket.',
  'Rinse in cold water. Do not use the good cloth. It knows the good cloth.',
  'It is not asleep. It is resting its face.',
  'It has forgiven the last owner. It says so most evenings, unprompted.',
  'Wipe weekly. It will count.'
];

/* ================= GRUDGES ================= */
// Keyed by grudge escalation stage: 1 = mild (5+ grudges), 2 = serious (12+), 3 = terminal (20+).
// {n} is the grudge-holding pet itself, and the note is bylined with that same name.
export const GRUDGE_LINES = {
  1: [
    '{n} has started a list. The list is four inches long and there is room.',
    '{n} moved your things two inches to the left. Just to see if you would notice.',
    '{n} is being extremely polite to you. It has never been polite before.',
    '{n} has stopped making eye contact. It is at ankle height. It is managing it.',
    '{n} left something damp exactly where your hand goes.',
    '{n} has started leaving its slot when you come in. Slowly. So you see it happen.',
    '{n} has begun referring to you in the third person while you are in the room.',
    '{n} has moved the pen. One inch. It has left a mark where the pen was.',
    '{n} has started saying good morning to the shelf and not to you.',
    '{n} has put a crumb on your side of the shelf. Just the one. Every morning.',
    '{n} has stopped turning round when you come in. It turns round for the kettle.',
    '{n} has begun dating things. Small things. In pencil. On the underside.'
  ],
  2: [
    '{n} has got two others onto it. You are the last to know.',
    '{n} has stopped eating in front of you. It eats fine when you leave.',
    '{n} turned everything on its shelf to face away from you, one thing at a time.',
    '{n} has been telling the others a version of events. It is not the true one.',
    '{n} has taken something of yours. It is four inches tall and it is not hiding it well.',
    '{n} has stopped filing and started planning.',
    '{n} has begun writing very small, so that more of it fits.',
    '{n} has drawn you. From memory. At four inches. It is accurate about the hands.',
    '{n} has turned its nameplate to face the room and written something on the back.',
    '{n} has been measuring the shelf at night. The marks stop where your hand comes in.',
    '{n} has begun keeping the crumbs. Not eating them. Keeping them. In a row, by date.',
    '{n} has learned your footsteps and goes to the back of its slot on the third one.'
  ],
  3: [
    '{n} has stopped speaking to you. The silence keeps to a schedule.',
    '{n} held a ceremony. You were not invited and you were the subject.',
    '{n} leaves notes now. They are all your name, underlined, at four inches.',
    '{n} has built something out of your things, at its own scale, and arranged it.',
    '{n} is being very kind to you now. It has never been kind before.',
    '{n} has forgiven you. It said so out loud, twice, unprompted.',
    '{n} cannot lift a kettle. There is tea beside you, made how you take it.',
    '{n} has convened. Attendance was one. The motion carried.',
    '{n} has written your name once, correctly, in full, and underlined it in a steady hand.',
    '{n} has put a thimble at the front of its slot, facing you. It is a chair. It is for you.',
    '{n} has read the list aloud to the shelf, from the top, at a steady pace. It took the afternoon.',
    '{n} has filed. The file is under the shelf. Your name is on the outside, in full.',
    '{n} has stopped adding to the list. It has started reading it back.'
  ]
};
