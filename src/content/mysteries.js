// Stable story IDs and route order are save keys. Each lead has its own
// evidence puzzle, reconstruction, collectible and two final outcomes.
function path(choice, task, item, icon, clue, answers, answer, hint, reveal, proof, evidence, question, a, b) {
  return {choice,task,item,icon,clue,answers,answer,hint,reveal,proof,evidence,question,endings:[a,b]};
}
const ending = (choice, benefit, text) => ({choice,benefit,text});
export const MYSTERIES = [
  {
    id:'frost', season:'Winter', title:'The thirteenth chime', color:'#a4dffc',
    opening:'At midnight the clock strikes thirteen. A tiny hand pushes a wet boarding pass under the door. It bears {p}’s name and an arrival date of yesterday.',
    paths:[
      path('Thaw the ticket','clean','Icebound fare','ticket',
        'Trains leave at 9, 10 and 11. The conductor rode the middle train. Your ticket is one train later. Which train are you on?',
        ['9 o’clock','10 o’clock','11 o’clock'],2,'The conductor caught the 10.',
        'The 11 is a funeral train for snowmen. The passengers are puddles now. {p} finds their hats still politely stacked in the luggage rack.',
        'tub','Collect the passengers','The bath fills with voices. They have missed their stop by a hundred winters.',
        ending('Rebuild the passengers','clean','{p} rolls twelve snowmen. One wears two hats and insists on buying a second ticket.'),
        ending('Carry them to sea','fuss','The passengers leave by drain. {p} gets a postcard from a very contented cloud.')),
      path('Interview the clock','fuss','Runaway minute','watch',
        'Every chime takes a minute away. The dial read 12 noon before three chimes. What time is it now?',
        ['11.57 am','12.03 pm','11.03 am'],0,'Count three minute marks backwards.',
        'Three tiny minutes huddle under the spring. One has packed a suitcase. “Our hours are appalling.” {p} offers them a hiding place.',
        'edge','Open the escape hatch','The minutes reach the edge. The clock offers every second Sunday off.',
        ending('Help them jump','fuss','{p} catches the fugitives in a mitten. The shelf is three minutes late forever, which suits everyone.'),
        ending('Negotiate a holiday','food','At twelve each Sunday the hands stop for lunch. {p} has never seen a clock eat so slowly.'))
    ]
  },
  {
    id:'root',season:'Spring',title:'Buried in bloom',color:'#9ce1b5',
    opening:'A shoot breaks through the plank. Instead of leaves it grows little paper teeth. {p} recognises the bite marks on a missing will.',
    paths:[
      path('Feed the roots','food','Probate pear','pear',
        'The will is inside the heaviest pear. Green weighs more than red. Yellow weighs less than red. Which do you pick?',
        ['Yellow','Green','Red'],1,'Red sits between the other two weights.',
        'Inside is a clause leaving the garden to whoever watered it last. A worm in a black tie has been weeping into the flowerbed for weeks.',
        'bowl','Catch the tears','The worm produces a measuring jug and an immaculate claim.',
        ending('Grant the inheritance','food','The worm leases the orchard to {p} for a pip a year. It names every pear after a relative.'),
        ending('Make a public garden','clean','{p} cuts a ribbon. The worm becomes head gardener, salary payable in yesterday’s newspapers.')),
      path('Wash off the ink','clean','Blackthorn nib','nib',
        'Only the first letter of each word survived. “Bring Every Eel.” What signed the will?',
        ['Bee','Eel','Tree'],0,'Read the initials in order.',
        'The bee signs again in pollen. It wants the dead orchard replanted exactly where the shelf stands. {p} asks whether a window box would count.',
        'lamp','Grow a test orchard','The first flower opens under glass. The bee circles it with an architect’s pencil.',
        ending('Plant the roof','fuss','The miniature orchard shades the shelf. {p} wears a blossom as a hard hat.'),
        ending('Give the bee a cutting','food','The bee flies off trailing a sapling. The first jar of honey comes back marked “Branch office”.'))
    ]
  },
  {
    id:'tide',season:'Summer',title:'The sea in the drawer',color:'#83e4dc',
    opening:'A foghorn goes off in the cutlery. {p} pulls out a drawer and finds an entire seaside town waiting for a lifeboat.',
    paths:[
      path('Question the lifeguard','fuss','Widow’s buoy','buoy',
        'Red flies before blue. White flies after blue. Only the middle flag calls a boat. Which one?',
        ['White','Blue','Red'],1,'Write the flags in the order they fly.',
        'A spoon rows ashore. The town has staged its own sinking to drive away a landlord who charges rent by the wave.',
        'yarn','Rig a tow line','The spoon can tow the whole village or just the landlord’s office.',
        ending('Move the town','clean','{p} resettles the population in a clean saucer. The tide comes in twice a day by teaspoon.'),
        ending('Tow the office out','fuss','The landlord discovers international waters. {p} receives the freedom of a very small pier.')),
      path('Scour the silver','clean','Siren’s fork','fork',
        'Saltwater blackens silver. The fork is bright, the knife is dark, the spoon is bright. What came out of the sea?',
        ['Spoon','Fork','Knife'],2,'Follow the tarnish.',
        'The knife is a fin. Beneath it a shark shows {p} a mouth full of missing baby teeth. Somebody sold it a very poor set of dentures.',
        'food','Set out soft food','The shark spits out a bill from the tooth fairy. She charged extra for the gaps.',
        ending('Return the teeth','food','{p} sorts thirty teeth by size. A grateful shark leaves a gummy impression in the butter.'),
        ending('Confront the fairy','clean','The fairy refunds every penny. {p} spends the settlement on a gold tooth the size of a boat.'))
    ]
  },
  {
    id:'leaves',season:'Autumn',title:'The last guest at supper',color:'#ffbb7c',
    opening:'There is an extra place at dinner. Each time {p} counts the chairs, one of them politely clears its throat.',
    paths:[
      path('Serve the empty chair','food','Hungry place card','chair',
        'The guest sits between a candle and a pie. There are three chairs in a straight row. Which place needs a plate?',
        ['Left','Right','Middle'],2,'Leave a neighbour on either side.',
        'A mouth appears in the seat. “For years I have held every dinner in this house. Nobody ever asked me to stay.” {p} pulls up a smaller chair.',
        'middle','Sit down together','The chair wants a new job. It has a fine singing voice and four excellent legs.',
        ending('Start a choir','fuss','{p} conducts. The chairs sing in four-part harmony until a stool brings everyone down an octave.'),
        ending('Enter the races','food','The chair wins by a leg. {p} brings home a pumpkin twice the size of the prize table.')),
      path('Play for the guest','game','Dinner bell','bell',
        'A knock means yes. Two mean no. “Are you alive?” Two knocks. “Are you hungry?” One knock. Who is waiting?',
        ['A hungry ghost','A full ghost','A living guest'],0,'The guest says no to life and yes to supper.',
        'The ghost of last year’s roast asks for the remains of its stuffing. {p} follows the smell of sage into the wall.',
        'bowl','Lay out a portion','The stuffing has become a person. The reunion is going badly.',
        ending('Offer separate plates','clean','Two clean plates travel down the table in opposite directions. {p} calls it a successful divorce.'),
        ending('Invite both to stay','fuss','The roast takes the spare room. The stuffing takes up drumming. {p} discovers earplugs.'))
    ]
  },
  {
    id:'thin',season:'The Thin Season',title:'A face on loan',color:'#e7a6fe',
    opening:'Something on the other side of the wallpaper asks to borrow a face for the evening. {p} finds an envelope full of smiles.',
    paths:[
      path('Try on a smile','fuss','Borrowed grin','mask',
        'Your grin has a dimple on the left side of a photograph. You hold the photo up to a mirror. Where is the dimple now?',
        ['Left','Right','Gone'],1,'Compare the left and right edges.',
        'The mirror smiles first. Its reflection is on strike until somebody lets it see the back of its own head.',
        'edge','Lift the wallpaper','{p} peers behind the mirror. There is an audience of reflections, each wearing a ticket stub.',
        ending('Show them backstage','fuss','The reflections applaud their own backs. {p} receives a standing ovation from the shoulders down.'),
        ending('Swap places at dusk','clean','The reflection takes the night shift. Every morning {p} wakes up washed and suspiciously well groomed.')),
      path('Challenge the stranger','game','Wick without flame','candle',
        'A candle casts one shadow per lamp. There are four shadows, and one lamp goes out. How many shadows remain?',
        ['Two','Four','Three'],2,'Each lamp takes exactly one shadow with it.',
        'The fourth shadow walks away alone. It belongs to a candle flame called Derek, who has worked every night since 1911.',
        'lamp','Light a replacement','Derek hands {p} a resignation letter. There is a scorched hole where the signature should be.',
        ending('Accept his notice','clean','Derek retires to a matchbox by the sea. {p} scrubs a century of soot off the ceiling.'),
        ending('Offer a day shift','food','Derek takes a job toasting bread. {p} never has to turn it over.'))
    ]
  },
  {
    id:'tenant',season:'After two mysteries',title:'The previous tenant',color:'#ffd784',
    opening:'Two keepsakes fit together like a key. Behind the skirting board, {p} finds a second shelf. Every resident has a place there. So do you.',
    paths:[
      path('Dust the empty places','clean','Landlord’s key','key',
        'Three hooks read 2, 4 and 8. The next hook always doubles the last. Which numbered key is missing?',
        ['16','10','12'],0,'Double eight.',
        'Key sixteen hangs around the neck of a carved wooden version of {p}. Its face is unfinished. On the bench lies your name, cut from the same wood.',
        'yarn','String the puppet','The little figure asks for the right to decide what it looks like.',
        ending('Give it the pencil','fuss','It draws an open door instead of a mouth and steps through. {p} keeps the pencil ready.'),
        ending('Offer a blank face','clean','The puppet wears a different expression each morning. Today it has chosen a beautifully rendered fried egg.')),
      path('Knock in code','game','Blueprint of nowhere','door',
        'Short means one, long means three. A short knock, a long knock and another short knock make what number?',
        ['Four','Five','Seven'],1,'Add one, three and one.',
        'A tiny caretaker opens door five. “Finally. My relief.” He hands {p} the deed to a shelf that has been watching yours grow.',
        'middle','Meet the caretaker','There is one condition in the deed. Somebody must always leave a light on.',
        ending('Join the two shelves','food','The caretakers knock through a wall and open a shared kitchen. {p} meets the person who has been finishing the milk.'),
        ending('Leave a night window','fuss','The window now lights both worlds. Every bedtime {p} waves once and waits for the other side to wave twice.'))
    ]
  },
  {
    id:'airmail',season:'Rainy days',title:'The cloud with a forwarding address',color:'#79d6ce',
    opening:'A single rain cloud follows {p} indoors. Every seventh drop lands in the shape of a letter. The last one is signed “Your former umbrella.”',
    paths:[
      path('Open the wet mail','clean','Raindrop seal','drop',
        'Three letters arrive at two-minute intervals. The last arrives at 8.06. When did the first arrive?',
        ['8.00','8.02','8.04'],1,'Three letters make two gaps.',
        'The first letter is a resignation. After eleven years of taking the rain for everyone else, the umbrella wants to see the sky.',
        'edge','Stand at the launch point','{p} unfolds a map on the edge of the shelf. The handle points straight up.',
        ending('Grant early retirement','fuss','The umbrella flies off. Every Sunday it sends {p} a postcard of a different shade of blue.'),
        ending('Offer it a new post','clean','{p} appoints the umbrella official rain collector. It spends the afternoon upside down, grinning.')),
      path('Follow the string','fuss','Cloud anchor','basket',
        'A balloon rises five shelves, sinks two and rises one. How many shelves higher is it?',
        ['Three','Five','Four'],2,'Take two from five, then add one.',
        '{p} finds a tiny balloon tethered to the umbrella. A damp pilot offers a lift for the price of one decent sandwich.',
        'food','Pack a picnic','The pilot eats the corners first. The balloon rises just high enough to see a second sky under the floor.',
        ending('Take the upper route','food','{p} lands on a cloud made of bread. The pilot opens a very small sandwich shop.'),
        ending('Explore below','fuss','Under the floorboards, {p} discovers a colony of lost umbrellas. They applaud by opening all at once.'))
    ]
  }
];

export const MYSTERY_ACHIEVEMENTS = [
  {id:'mystery-first',label:'Under the floorboards',hint:'Finish a three-day mystery.',desc:'Kept the first piece of evidence.',toastLine:'Nobody is throwing that away now.',check:s=>!!s.mysteries?.finds?.length},
  {id:'mystery-year',label:'A year in evidence',hint:'Solve a file from each of the four seasons, in any month.',desc:'Solved a winter, spring, summer and autumn file.',toastLine:'The calendar has been called as a witness.',check:s=>MYSTERIES.slice(0,4).every(m=>s.mysteries?.finds?.some(f=>f.id===m.id))}
];
