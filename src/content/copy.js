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
      'Is chewing the shelf. Slowly.',
      'Has climbed into the bowl. There is room on either side of it.',
      'Has drawn a bowl on the wood and licked the drawing.',
      'Turned the bowl over and got underneath. Is still under there.',
      'Is holding one crumb. Has been holding it since this morning.',
      'Has licked the shelf down to a previous owner’s varnish. Prefers that one.',
      'Pushed the bowl off the shelf. The bowl was already empty. It went anyway.',
      'Says it is not hungry. Has described three dinners it once had.',
      'Has dressed a crumb in dust to make it look bigger. Ate the coat first.',
      'Is small enough to sleep in the bowl and has stopped pretending otherwise.',
      'Has started on the dust. Reports that the dust is fine.',
      'Has licked the glaze off one side of the bowl. That side is matte now.',
      'Is giving the last crumb a funeral. The burial is mouth-first.',
      'Found a raisin under the bracket. Told it to stop pretending to be a relative.',
      'Ate the dust off its own nameplate and left the rest for later.',
      'Is holding the bowl up to show you the inside. Has been holding it since four.',
      'Chewed the corner off its nameplate. It tasted of varnish. It kept going.',
      'Has bitten the painted biscuit on its bowl. The bowl is down a biscuit.',
      'Held a séance for the last crumb. Asked it whether there were more where it went.',
      'Has been sitting in the bowl since the rounds went past. The rounds did not stop.',
      'Licked the number off the front of its slot. Says it tasted of nothing. Says it twice.',
      'Is eating the dust off the crumb and leaving the crumb.',
      'Has drawn a biscuit on the wood at four inches and is guarding it.',
      'Has put the bowl on its head. It fits. It is not coming off until something goes in it.'
    ],
    furious: [
      'Ate four inches of shelf and is standing on the part it ate.',
      'Went to bite the shelf. Got tired halfway. Is resting on it with its mouth open.',
      'Cannot starve. Has looked into this. Is furious about the finding.',
      'Bit through the bowl. The bowl is ceramic. Its teeth are fine.',
      'Has divided the shelf into food and not-yet-food.',
      'Has been at one corner of the shelf for six hours. The corner is a curve now.',
      'Ate a screw out of the bracket. The bracket was doing something.',
      'Is gnawing the number off its slot.',
      'Has eaten the label off the underside of the shelf.',
      'Tried eating its own shadow. Waited for it to cool first.',
      'Says it will eat the shelf. It is four inches tall. It has started.',
      'Took the bowl to the back of its slot and sat in it, facing out.',
      'Has eaten its menu. It is asking whether the dessert page was edible too.',
      'Ate the raisin from the gym. The gym is closed.',
      'Has eaten the eraser. The eraser was the size of it. It took the afternoon.',
      'Bit the bracket. The bracket rang. It is still ringing, faintly, at the far end.',
      'Has taken a bite out of the front edge. The bite is exactly its width.',
      'Went for your finger, got the cloth, and is eating the cloth.',
      'Ate the varnish off its whole slot. The slot is pale. It is the only pale one.',
      'Is chewing the shelf from underneath, where you cannot see it. You can hear it.',
      'Tried to look like it was wasting away. Its mould only allows the one shape.',
      'Has eaten the line between its slot and the next. There is no line now. It is starting on the next.',
      'Bit the care rounds. The rounds were your hand. It has not apologised to the hand.',
      'Went over the edge for a crumb it saw on the floor. Got up. Came back the long way with nothing.',
      'Has eaten the note about being hungry. Requests a thicker paper next time.',
      'Is chewing the plank at the bracket end. The plank has started to lean.',
      'Ate the dirt off its feet. Sat back down. Ate the same dinner again.'
    ]
  },
  fuss: {
    annoyed: [
      'Waited at the front of its slot. You walked past twice.',
      'Left a warm patch on the wood the size of a thumbprint. You did not touch it.',
      'Sat up at your footsteps. It was the radiator.',
      'Pretended to faint into your palm. Missed the palm. Is still committed to the faint.',
      'Rehearsed a conversation with you and got both parts wrong.',
      'Has practised looking abandoned. Used the mirror. Abandoned the mirror too.',
      'Turned its back, then checked over its shoulder to see if that had worked.',
      'Has been keeping track of who you picked up first. It was not this one.',
      'Would like to be held. Will not be the one who says so.',
      'Arranged itself decoratively an hour ago and has not been able to stop.',
      'Has practised being picked up. Alone. Against the side of the bowl.',
      'Wrote “FREE TO GOOD HAND” on its nameplate. Underlined hand.',
      'Watched your hand go past. Followed it with its whole body. Fell over.',
      'Is sitting exactly where your thumb was on Sunday. The wood is cooler now.',
      'Has been at the front of its slot with one hand up since you came in.',
      'Sat up when the kettle clicked. It has learned the kettle means you.',
      'Has been leaning against the bowl the way it would lean on a hand.',
      'Has put itself in a tissue like a little parcel. The parcel keeps clearing its throat.',
      'Has been at the front of its slot since the rounds. The rounds went past at arm’s length.',
      'Watched you read the notes. Was in three of them. You did not look up.',
      'Sat where the light falls so you would see it. The light moved. It has not.',
      'Was picked up by the rounds hand and put down by it. Would like the other hand.',
      'Has been facing the moon instead of the door. The moon has not come in either.',
      'Sat up when you said its name. You were reading the note out. It sat up anyway.'
    ],
    furious: [
      'Has turned to face the wall. It has been hours and it does not get tired.',
      'Tried to slam a door. Has only the bowl. Sat in it loudly.',
      'Says it does not need anyone. Is four inches tall on a shelf you put up.',
      'Has unlearned your name and has been practising not knowing it.',
      'Is pretending to be dead for attention. Forgot to stop correcting your dusting.',
      'Will not be picked up. Has made itself heavier. It weighs the same.',
      'Withdrew to the back of its slot. Six inches. It took an hour.',
      'Has gone rigid. You can move it. It will go back.',
      'Wrote a goodbye and left it where you would find it. It has nowhere to go.',
      'Is not speaking to you. Has been not speaking to you since Tuesday, out loud.',
      'Has replaced your drawn portrait with a thumb. Says it has kept the useful bit.',
      'Practised biting the hand that feeds it. Practised the apology with its mouth full.',
      'Has turned its nameplate to the wall as well. The whole slot is facing away.',
      'Made itself a headstone from a crumb. Ate it halfway through the sobbing.',
      'Went rigid when the cloth came near. Stayed rigid when it left. Is still rigid.',
      'Has moved to the far end of the shelf, one slot at a time, over two days. On foot.',
      'Has pushed the bowl to the front of its slot, on its side. It is a wall now.',
      'Is sitting on your side of the shelf with its back to you. It walked there for this.',
      'Dug itself a little grave in the dust. Refuses to lie in it until you are watching.',
      'Has stopped facing the door and started facing the moon. The moon comes in every night.',
      'Wrote its slot number on the wall and crossed it out. It does not want to be found by number.',
      'Has moved to the edge and is sitting with its back to the room and its feet over the drop.',
      'Went past you on the way to the far slot. Did not stop. It took the whole afternoon not to stop.',
      'Has pulled the crumb in front of itself like a wall and is behind it, not looking.',
      'Read the note about itself, turned it face down, and sat on it.'
    ]
  },
  clean: {
    annoyed: [
      'Something is growing on it. It has named the something.',
      'Is tacky to the touch. Leaves a print on the wood and takes the print with it.',
      'Has developed a texture. It is proud of the texture.',
      'Left a ring on the shelf. The ring is not drying.',
      'Is furred with dust and calls it a coat.',
      'The mildew on its back has mildew. It is calling itself a grandparent.',
      'Smells like something died in a doll’s house and the doll covered it with a rug.',
      'Left a print on the underside of the shelf above.',
      'Is sticky. Has picked up two crumbs and a hair and is wearing them.',
      'Has stopped being wiped down and started being negotiated with.',
      'Was clean on Tuesday. The shelf disagrees about Wednesday.',
      'Has a crumb stuck to its head. It bows whenever it wants a sniff of dinner.',
      'Is leaving a print each time it sits. The prints are getting darker.',
      'The cloth was left near it. It has moved four inches away from the cloth.',
      'Has parted the dust on its head. The parting is cleaner than the face.',
      'Leaves a mark on your finger. The mark comes off. Eventually.',
      'Has a fine fur of dust along the top edge and has parted it.',
      'Has picked up a hair longer than itself and is wearing it like a sash.',
      'Has a crumb stuck to its back and has been told, and has decided the crumb is a passenger.',
      'Left a print on the plank shaped like a smaller version of itself, walking away.',
      'Has gone the colour of the plank on one side. That side faces the plank.',
      'Has dust on its top edge deep enough to write in. Something has been written in it.',
      'Is leaving a mark on the cloth now, not the other way round.',
      'Scratched its back. Something in the dust scratched back. It asked for the other side.'
    ],
    furious: [
      'The dust is standing up on its own. It has become load-bearing.',
      'A crumb has stuck to it. It has begun feeding the crumb.',
      'The wood under it has gone soft. That part of the shelf is soft now.',
      'Has left a trail from its slot to the edge and back. The trail is still wet.',
      'Something lives underneath it. It complains about the noise upstairs.',
      'Pressed against the wall. Came away with wallpaper.',
      'Has begun to shine. Nothing clean shines like that.',
      'The bathwater tried to climb back onto it.',
      'Went through the paper towel. Both of them.',
      'Its slot has taken the color of it. That slot is that color now.',
      'Has left a mark on the wood shaped exactly like itself.',
      'You will need gloves. You will not get the gloves back.',
      'Smells. Says the shelf smells. The shelf did not smell on Monday.',
      'Left a print on the wall at four inches. The print has a texture.',
      'The dust has closed over it. Something inside the dust is still moving.',
      'Has stuck to the shelf. Was lifted. Some of the shelf came with it.',
      'There is a clean patch under one foot. It is standing on it to hide the shame.',
      'The bowl has a ring in it now, the shape of the thing that sat in it.',
      'A second crumb has arrived to be with the first. Both are being fed.',
      'The fuzz on its side leans towards the light. It keeps turning it away, out of spite.',
      'Left an outline on the wood. Lay down inside it to see how a crime scene would suit it.',
      'Has grown a second texture on top of the first. The first is still under there, going.',
      'Left a ring on the plank so dark the plank has a slot in it now that nothing will use.',
      'The dust on it has started to lean the way the plank leans.',
      'Was wiped. Wiped back. There is a mark on the cloth in the shape of a small hand.',
      'A crumb is stuck to its stomach. It calls this meal prep and will bite the cloth.',
      'Left a print on the mirror at four inches. The print blinked.',
      'Smells of the rounds. The rounds were your hand. Your hand smells of it now.'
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
    'Ate. Said nothing. Sat down against the bowl.',
    'Ate the whole thing and then got into the bowl.',
    'Dragged dinner behind the bowl. You could still see all of it eating.',
    'Ate half. Put the other half underneath itself.',
    'Finished the crumb. Ran a tongue along your fingerprint for anything left.',
    'Licked the bowl until the bowl moved, then followed it.',
    'Ate with both hands. It has two hands today.',
    'Braced its feet against the bowl and pulled the crumb into its mouth.',
    'Ate it, turned the bowl over and waited for the chewing underneath to stop.',
    'Wanted a different one. Ate this one. Wanted a different one.',
    'Held the food up to the light, looked through it, and ate it.',
    'Ate, and has stayed by the bowl in case that happens again.',
    'Held a moment of silence for the crumb. Chewed through most of it.',
    'Ate it in the bowl, then ate the crumbs off the rim, then checked under the bowl.',
    'Took a bite larger than its head. Waited, politely, for the rest of its head to catch up.',
    'Ate lying down in the bowl. It now understands the appeal of an open casket.',
    'Ate, then put both hands on the bowl and pushed it toward you. Empty.',
    'Ate it faster than it could have chewed it. Sat down. Hiccupped once.',
    'Ate all of it, then licked your fingertip in case there was more on there.',
    'Ate, and has fallen asleep with its head on the rim of the bowl.',
    'Said grace. It was addressed to something under the floorboards. Something said amen.',
    'Ate like it was its last meal. It has had eleven thousand last meals. It is getting good at them.',
    'Ate the crumb, then held a small wake for it, then ate the flowers from the wake.',
    'Chewed with its mouth open so you could watch the crumb go. It wanted a witness.',
    'Ate it, burped, and a moth flew out. The moth looked as surprised as anyone.',
    'Ate, then licked the bowl, then licked your thumb, then looked at your other thumb with intent.'
  ],
  fuss: [
    'Leaned into your thumb. Something clicked back into its socket.',
    'Fell asleep mid-fuss holding your finger. Has not let go.',
    'Closed its eyes and went soft all the way through. Took about a second.',
    'Permitted it. Sat down afterwards where your hand had been.',
    'Purred, then acted like nothing had happened.',
    'Purred. An answering rattle came from inside the shelf.',
    'Turned itself over to be got at properly.',
    'Pressed its forehead against your nail and slid a loose tooth into your palm.',
    'Tried to purr. Sounded like something being dragged across a cellar. Kept going.',
    'Hid its teeth against your finger. For once, that is the reassuring arrangement.',
    'Went limp. The stitches held; everything inside moved to one end.',
    'Pressed its face into your thumb and stopped moving.',
    'Put its full weight against your finger. Almost some weight.',
    'Climbed onto your finger and would not be put down. Was carried about for a while.',
    'Leaned so hard into your thumb it tipped over when you moved it.',
    'Warmed in your hand. A second patch warmed beside it.',
    'Pressed against your fingertip until the impression showed through its back.',
    'Put one hand on your finger and left it there for the whole thing.',
    'Purred. The nameplate buzzed with it.',
    'Shut its eyes and leaned. Kept leaning after the finger had gone.',
    'Purred so hard a tooth came loose. Gave it to you. You have to keep it now. Those are the rules.',
    'Went limp in the way the recently deceased do in films. Opened one eye to check you were impressed.',
    'Pressed its cold little face into your palm and said “warm” like it was reading your will.',
    'Let you stroke it, then whispered the date you will die. Then said “kidding”. Then did not blink.',
    'Nuzzled your wrist, found the pulse, and stayed there listening to it like a radio.'
  ],
  clean: [
    'Held up its chin for the cloth. There was more chin than expected.',
    'Fit entirely in the cloth. Was carried. Allowed it.',
    'Got inside the cloth and pulled the edges shut. The cloth started breathing.',
    'Washed behind its ears. Found a smaller set.',
    'Smells of nothing now. It preferred smelling of something.',
    'Came out spotless. Put a little dirt back on, for the resemblance.',
    'Lifted a fold for the cloth. There was a second fold underneath, facing the other way.',
    'Bit the cloth. Let it go when you found the itchy bit.',
    'Dried against your wrist. Left an outline with one finger too many.',
    'Admired its clean feet. Lifted them both. Fell over.',
    'Squeaked when it was rubbed. Both of you heard it.',
    'Shook itself dry. Looked surprised that you were wet.',
    'Came out a shade lighter. Asked whether you could wash off the expression too.',
    'Was rinsed. Something fell out that it insists was never part of it.',
    'Held its arms up. You wiped one, then the other, then the one behind.',
    'Stayed inside the cloth. You could hear it licking the side you had not used.',
    'Was wiped. Squeaked on the second pass. Squeaked again on purpose.',
    'Came out clean and went straight to check the dust was still there.',
    'Held very still while its face was done. Held stiller for the second go.',
    'Patted its stuffing back through the seam. Kept one piece out to clean its teeth.',
    'Was scrubbed until something that was not dirt came off. It had a face. It waved.',
    'Came out so clean it looks embalmed. It is thrilled. It is asking for an open casket.',
    'Lay perfectly still to be washed, arms crossed on its chest. Nobody asked it to do that.',
    'Rinsed off. The water went black, then red, then clear. It says that is normal. It says it twice.',
    'Held still for the cloth, then rolled straight back in the dust, like a dog, or a grave robber.'
  ]
};

export const OVERFED = {
  food: [
    'Was not hungry. Ate it. Is visibly wider.',
    'Turned it down, then took it into its slot for later.',
    'Is full and horizontal. Has requested flowers, in case it cannot get back up.',
    'Ate past the point of dignity and is not embarrassed.',
    'Has stopped fitting in the bowl.',
    'Has hidden the extra helping under itself. Looks like it is burying a relative badly.',
    'Swore on its life it could not eat another crumb. Immortal. Ate it.',
    'Ate it. Has gone round. Cannot see its own feet and has stopped looking.',
    'Took it, walked to the edge, dropped it over, and came back for another.',
    'Is lying on its back beside the bowl with the last crumb resting on its stomach.',
    'Has stored it under the nameplate with the rest. The nameplate is tilting.'
  ],
  fuss: [
    'Wriggled off. You are the clingy one now.',
    'Has had enough. Will want more in ten minutes. Has been told this.',
    'Went limp to make you stop. It worked. It regrets that it worked.',
    'Requested space. Got it. Came back four inches.',
    'Left mid-fuss to prove it could.',
    'Has been fussed so flat it could be posted. Is checking for a stamp.',
    'Is too warm now, and blames the hand.',
    'Has been fussed flat. Is slowly regaining its shape.',
    'Walked off, sat down four inches away, and looked back to check you had noticed.',
    'Went under the bowl. The bowl is a no.',
    'Has been stroked in the wrong direction and is smoothing itself down.'
  ],
  clean: [
    'Is already clean. This is harassment.',
    'Was clean. Is now damp. Well done.',
    'Says you are scrubbing off its personality.',
    'Has been cleaned down to the base layer. There was meant to be more of it.',
    'Squeaks now. Did not squeak before.',
    'Is so clean it looks freshly made. Has to introduce itself through gritted teeth.',
    'Is worried you are trying to erase it. Keeps offering you the bad side first.',
    'Is clean enough to see through in places. That was not the aim.',
    'The cloth knows its shape now. That is too many times.',
    'Was already dry. Is now dry and cross, and slightly smaller.',
    'Has taken the cloth and is sitting on it so it cannot happen again.'
  ]
};

export const HAPPY_NOTES = [
  'Is content. Do not make it weird.',
  'Slept in the sun on the wood and went warm all the way through.',
  'Sat on your thing. Considers this affection.',
  'Has decided to keep you. For now.',
  'Napped belly up in full view. Four inches of complete trust.',
  'Hummed something and stopped the second you looked up.',
  'Left the good end of the shelf free. Will deny it was on purpose.',
  'Started to complain, thought about it, and stopped.',
  'Was found asleep facing the door with the door open.',
  'Has no complaints today and would like that noted as unusual.',
  'Smiled. It was brief. It happened.',
  'Is, against all evidence and effort, happy.',
  'Went the whole day without blaming anybody.',
  'Let you leave the room without comment. That is new.',
  'Sat in your hand and did not check whether it could get out.',
  'Has been in the same square all day, warm, doing nothing at all.',
  'Fits in a teacup and spent the afternoon proving it.',
  'Made a small sound at nothing, then made it again to hear it.',
  'Rolled onto its back on the wood and stayed there. That is the report.',
  'Is fine. Has been fine since Tuesday. Nobody has looked into it.',
  'Fell asleep in the bowl with one foot over the side.',
  'Has been humming into the wood all afternoon. The shelf is very slightly warmer.',
  'Sat in the sun until the sun moved, then moved with it, one inch at a time.',
  'Is flat on its back in the middle of its slot with all four limbs out. Content.',
  'Waited at the front for you and, when you came, did not pretend it had not.',
  'Has been sitting in your palm print on the wood since you left. It fits.',
  'Purred at the radiator. The radiator was off. It did not matter.',
  'Rolled a crumb to the front of its slot and left it there for you. That is a gift.',
  'Was warm all the way through when you picked it up and stayed warm after.',
  'Made a small nest of dust and sat in it, pleased.',
  'Watched a moth for an hour and did not eat it. That is fondness.',
  'Went to sleep with its back against the nameplate, like a headboard.',
  'Has been quietly pleased about something all morning. It is a crumb.',
  'Sat on your finger like a perch and looked out at the room, very small, very sure.',
  'Has not faced the wall once today. The wall has not come up.',
  'Slept the whole night in the exact center of its slot and woke up in it.',
  'Let you scratch under its chin and put its chin up higher to help.',
  'Sat in the warm square with the crumb and asked for nothing. Not once.',
  'Watched the moon through the mirror until the moon moved on. Went to sleep facing where it had been.',
  'Was moved to a new slot and liked it. Sat down in it at once. That has not happened before.',
  'Has been warm since the fuss and has kept very still so as not to lose it.',
  'Let the rounds go past and did not count its place in the line.',
  'Rolled onto its back in the light and stayed there until the light moved. Then rolled after it.',
  'Fell asleep with one hand on the crumb. The crumb is still there. So is the hand.',
  'Read the note about itself and left it up. That is the first one it has left up.',
  'Was put back the right way round and has been sitting very straight about it since.',
  'Has a crumb, a warm square and the light. Has not asked what the catch is.'
];

/* What the board says about a sleeper. This slot used to hold one hardcoded string
   ("Asleep. Has left a note reading later.") for every nocturnal creature on every
   check, forever. It is third-person reportage, unlike its first-person twin
   DREAM_LINES in content/inner.js, which is what the same creature is dreaming. */
export const SLEEPING_NOTES = [
  'Asleep. Has left a note reading "later".',
  'Asleep with its back to the room. That took some arranging.',
  'Asleep. One arm out over the edge of the slot, as far as it goes.',
  'Asleep since the light changed. Nothing has been filed since.',
  'Out cold and holding something. Nobody has established what.',
  'Asleep in the position it complains about being moved into.',
  'Fell asleep mid-grievance. The grievance is still open.',
  'Asleep, and breathing in a way that carries further than you would think.',
  'Asleep on the warm side of the plank. It found it in the dark.',
  'Asleep. It will deny the whole afternoon.'
];
export const ASLEEP_LINES = [
  'Was asleep. Is now awake and unimpressed.',
  'You woke it. It has all the time there is to remember that.',
  'It is daytime. It is nocturnal. This was always going to go badly.',
  'Opened one eye, closed it. That was your answer.',
  'Surfaced, registered the disappointment, went back under.',
  'Went back to sleep louder, so you would know.',
  'Is technically awake now. Structurally, still asleep.',
  'Was warm and folded and is now neither.',
  'Grumbled in its sleep. It was about you.',
  'Has been moved four inches and has not noticed.',
  'Slept through the whole thing. You may have to do that again.',
  'Was folded in half asleep. Is unfolding. It takes a while.',
  'Opened both eyes at once. That is how you know it is serious.',
  'Woke up, looked at your hand, looked at the bowl, went back to sleep.',
  'Is asleep on its feet. Was nudged. Is still asleep on its feet, slightly to the left.',
  'Sighed in its sleep. The dust in front of it moved.',
  'Was dreaming. Its feet were going. You have stopped the feet.',
  'Woke, took one crumb from beside it, ate it, went back under. Efficient.',
  'Is awake. Is pretending not to be. Its eyes are shut too hard.',
  'Was asleep in the bowl. Is now awake in the bowl. Has not left the bowl.'
];

/* Overnight and shelf-level. Bylined "the shelf", no cast, no speaker — form 5
   (found object) and the raw material for form 4 (list). The unit of measurement
   here is the inch and the slot, because that is the size of the world. */
export const EVENTS = [
  'Everything on the shelf is one inch to the left this morning. Including the shelf.',
  'A small wreath has been left on the empty slot. It is addressed to whoever is next.',
  'The houseplant has been dug up and replanted, facing the other way. It looks relieved.',
  'Someone has chalked a pentagram under the bowl. It is badly drawn. It worked anyway.',
  'There are footprints in the dust leading up the wall and across the ceiling. They are small. They are wearing heels.',
  'A funeral procession went past at 3am. It was four inches tall. Nobody on the shelf was invited, and they are furious.',
  'The drawer has been breathing all night. Slow, contented breaths, like it has eaten.',
  'A note under the door reads “WE KNOW”. Everyone on the shelf is pretending it is for someone else.',
  'Every resident woke up holding a single tooth. Nobody will say whose. Everyone is smiling with their mouth closed.',
  'A tooth was found on the floor. Nobody is missing one.',
  'They were all facing the same direction this morning. Nothing was moved.',
  'A chore chart went up overnight. Monday to Sunday, and an eighth column headed AFTER.',
  'One square of the shelf has deeper dust than the rest. Nothing has ever sat there.',
  'Something has been buried in the houseplant. It is best left there.',
  'Something was on the top shelf this morning. Nothing here can climb.',
  'A hole has appeared in the wall, four inches up.',
  'The line of dust along the front edge has one gap in it, four inches wide.',
  'Something was singing very quietly after midnight. It knew the words.',
  'A second set of prints appeared beside the usual ones. They stop mid-stride.',
  'The temperature dropped for six minutes at 3am. It has been noted.',
  'Every reflective thing on the shelf is facing the wall.',
  'Something counted to nine in the night and started again.',
  'The wood under the shelf is warm, and has been warm since Tuesday.',
  'A gap has been left in the middle of the shelf. Nothing will sit in it.',
  'A drawing was found under the shelf. It is this room, from above.',
  'Crumbs have been left in a line. The line goes over the edge.',
  'A bottle cap has become a hot tub. The water is room temperature.',
  'An escape rope hangs over the edge. It ends well before the floor.',
  'The shelf was dusted on Sunday. There is a clean square where nothing stands.',
  'A slot has been swept clean and left empty. It is not the empty one.',
  'The bracket has three screws. It was put up with four.',
  'There is a gym on the shelf now. The weight is a raisin.',
  'A folded receipt has become a guest bed. Nobody fits. They take turns trying.',
  'A tiny ladder has appeared. It reaches the bottom of the shelf it is on.',
  'There is a smell of hot dust and nothing on this shelf is plugged in.',
  'A dust bunny has been shooed away. It is bigger than the residents.',
  'The clock in the other room stopped at the same time three nights running.',
  'Something has been eating the varnish, in a straight line, along the front.',
  'A wet ring appeared on the wood overnight. Nothing here holds a cup.',
  'The shelf creaked at 4am under a weight it does not have.',
  'The shelf has a beach now. It is a sanding accident.',
  'A piece of fluff has been given the best spot. Apparently it is visiting.',
  'A sign says MIND YOUR HEAD. It is under the shelf. They made it for you.',
  'A tooth has been put back. It is not in the place the last one was.',
  'The underside of the shelf has been written on. The writing is very small.',
  'The bracket has been polished on one side. The side nobody can reach.',
  'A raisin has been placed in the exact center of the shelf, on a folded square of paper.',
  'The nameplates were all straight this morning. They were not straight last night.',
  'A second, smaller shelf has been drawn on the wall under the first. In pencil. To scale.',
  'The eraser has gone. There is a clean rectangle in the dust where it lived.',
  'Every bowl on the shelf has a single crumb in it. Nobody was fed overnight.',
  'A tally has appeared on the underside of the shelf. It is in fours, with the fifth struck through.',
  'The dust has been swept into one corner and shaped. It is a small shelf.',
  'There is a fingerprint on the wood. It is far too small to be yours.',
  'The bulb flickered at 3am, once for each slot, and stopped.',
  'A line formed at the front edge before dawn. Nothing was at the front of it.',
  'A crumb was carried from one end of the shelf to the other overnight. It took all night.',
  'The shelf smells of a wet coat. There is no coat.',
  'The gap in the front dust has widened to five inches. Nothing here is five inches.',
  'The bowl at the far end has been turned upside down and something has been put under it.',
  'A hair has been tied across the front of the shelf, at four inches, taut.',
  'A nameplate has been turned round. It says the same thing on the back, in a smaller hand.',
  'The bracket is warm. The wall around the bracket is not.',
  'A wet footprint, four inches from the edge, pointing back.',
  'The previous owner’s name is under the varnish at the far end. It was not there on Monday.',
  'A raisin has been rolled to the edge and left balanced there. It has not fallen.',
  'The dust along the back wall has been signed.',
  'Something has scratched a door into the wall at the back of slot twelve. It is shut.',
  'Something made a bed out of the cloth in the night. The cloth was in the kitchen.',
  'The shelf was measured in the night. The chalk marks are an inch apart and go over the edge.',
  'The underside of the shelf is warmer than the top of it. Nothing sits under the shelf.',
  'A sock has been brought up. It is being used as a corridor.',
  'Every crumb on the shelf has been moved one slot to the right. The bowls have not.',
  'The pencil marks on the wall behind the shelf go up in quarter inches and stop at four.',
  'The moon was in the mirror at two. Everything on the shelf was facing it.',
  'A crumb has been moved to the exact centre of one slot and left there, on purpose.',
  'Every nameplate on the shelf has been turned to face the door. Nobody was awake.',
  'The care hand has been drawn on the wall under the shelf, at four inches, with wheels.',
  'The plank has a new lean. It leans towards the door.',
  'There is a line of dust along the front of the shelf with one clean footprint in it, facing out.',
  'The light was switched on at three. Nothing here can reach the switch.',
  'The notes have been read. Three of them have been underlined, in pencil, from the bottom up.',
  'The crumbs were counted in the night. The total is written under the shelf and crossed out once.',
  'The dust in one slot has been swept into the shape of a moon.',
  'The previous owner’s spoon has been brought up. Nothing here has ever seen the previous owner.',
  'One slot on the shelf is warmer than the rest. It is the empty one.',
  'The bracket was tapped in the night, once per slot, and then once more for a slot that is not there.',
  'Something has scratched a tally into the plank at the far end. It is in fives. It stops at four.',
  'The moon came through the window at one and the shelf turned to meet it, one slot at a time.',
  'A second bowl has appeared. It is a bottle cap with a crumb in it and a nameplate reading GUEST.'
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
  'Bartholomew', 'Gnash', 'Miss Teeth', 'Pudding', 'The Reverend', 'Snaggle', 'Doreen', 'Wretch',
  'Buttons', 'Mildew', 'Sir Nibbles', 'Grandma', 'Tuesday', 'Hex', 'Marshmallow', 'Custard',
  'The Landlord', 'Prudence', 'Gob', 'Winifred', 'Beverly', 'The Widow', 'Gravy',
  'Nubbins', 'Small Kevin', 'Aunt Vera', 'Chompy', 'Poultice', 'Dread Nancy', 'Bisque', 'Moth',
  'Gristle', 'Peaches', 'Uncle Bramble', 'Sister Margaret', 'The Auditor', 'Vellum',
  'The Understudy', 'Cutlet', 'Miss Fortune', 'Gizzard', 'The Sublet', 'Old Nana',
  'Weevil', 'The Deposit', 'Corncob', 'Sourdough', 'The Notary', 'Bramwell', 'Mothball',
  'The Intern', 'Reverend Tuesday', 'The Estate', 'Buttercream', 'Doily',
  'The Codicil', 'Aunt Ruth', 'Great Aunt Something', 'The Second Mrs. Hobbs',
  'Nobody You Know', 'The Executor', 'Little Consequence', 'Mrs. Pilchard', 'The Deceased',
  'Prognosis', 'Nurse Fenwick', 'The Locum', 'Matron', 'Lozenge', 'Second Opinion', 'Tincture',
  'Ointment', 'The Verger', 'Councillor Pest', 'The Sexton', 'The Curate', 'Alderman Grubb',
  'The Beadle', 'HOA Notice', 'Deacon Mottle', 'Drizzle', 'Condensation', 'Sleet',
  'Rising Damp', 'Overcast', 'Mizzle', 'Black Ice', 'The Under-Butler', 'Second Footman',
  'The Night Porter', 'The Governess', 'Scullery', 'The Boot Boy', 'The Housekeeper',
  'Bite Risk', 'Trip Hazard', 'Splinter', 'Nettle', 'Papercut', 'Small Print', 'Form 12B',
  'Exhibit A', 'Annex C', 'The Appendix', 'Clause 9', 'Pending', 'The Invoice',
  'Reference Number', 'The Buffet', 'Leftovers', 'Vol-au-Vent', 'Coleslaw', 'Aspic', 'Suet',
  'Dripping', 'Cold Cuts', 'Dumpling', 'The Jell-O', 'Little Sorrow', 'Poor Edwin', 'Tallow',
  'Tuppence', 'Master Nobody', 'Young Regret', 'Little Wick', 'Small Grief', 'Moist',
  'Recently', 'Nearly', 'Adjacent', 'Formerly', 'Ajar', 'Tepid', 'Overdue', 'Clammy',
  'Meanwhile', 'Ongoing', 'Beige', 'The Bereaved', 'Probate', 'Wreath', 'The Plot',
  'Saint Ordinary', 'Auntie Blight', 'Cousin Damp', 'Aunt Enid', 'Acting Manager',
  'Sub-Warden', 'The Deputy'
];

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
