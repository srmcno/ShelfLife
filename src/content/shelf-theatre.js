// Small performances on the actual shelf. Dialogue is plain text; {a}/{b}
// refer only to the residents selected for this performance.
const line = (actor, text) => ({ actor, text });
const variant = (id, action, title, mode, summary, ...lines) => ({ id, action, title, mode, summary, lines });

export const SHELF_SCENES = [
  { kind: 'bath', title: 'An unrequested bath', propKind: 'tub', minActors: 1,
    requirements: 'An awake resident within two spaces of a tub. A nearby witness may get splashed.',
    variants: [
      variant('bath:inventory', 'bath', 'Something in the water', 'solo', '{a} watched a single bubble rise from somewhere private and blamed the plumbing.',
        line(0, 'That bubble came out of me.'), line(0, 'Put it back. It had my best thoughts.')),
      variant('bath:estate', 'bath', 'A very small estate', 'solo', '{a} sank into the tub and immediately declared it a burial plot with plumbing.',
        line(0, 'This is my marsh now.'), line(0, 'Nobody flush until I finish brooding.')),
      variant('bath:splash', 'bath', 'Intimate weather', 'pair', '{a} climbed into the tub. {b} caught a suspiciously warm splash on the far side.',
        line(0, 'The bath is lovely today.'), line(1, 'Why is my corner suddenly warm?'), line(0, 'I have simply warmed our relationship.')),
      variant('bath:weather', 'bath', 'A local weather event', 'pair', '{a} splashed once. {b} began drafting a drowning complaint while completely dry above the ankles.',
        line(0, 'A vigorous soak builds character.'), line(1, 'My ankles are filing a flood claim.'), line(0, 'Wonderful. Tell them I waved.'))
    ] },
  { kind: 'lamp', title: 'Who owns the light?', propKind: 'lamp', minActors: 1,
    requirements: 'An awake resident near a lamp. Light-loving and shade-loving neighbours disagree about the switch.',
    variants: [
      variant('lamp:on', 'lamp', 'An audience of shadows', 'on', '{a} snapped the lamp on to give its shadow a fair look at the crime scene.',
        line(0, 'There. Now someone can see what I endure.'), line(0, 'Even my shadow looks disappointed.')),
      variant('lamp:on-again', 'lamp', 'The inspection light', 'on', '{a} flipped the lamp on to interrogate a suspicious crumb. The crumb cracked under pressure.',
        line(0, 'Confess. Who dropped you here?'), line(0, 'Fine. You may stay on the shelf until trial.')),
      variant('lamp:off', 'lamp', 'Privacy for four inches', 'off', '{a} killed the lamp and immediately began practising its villainous posture in the dark.',
        line(0, 'Some faces are meant for candlelight.'), line(0, 'Mine prefers a power cut.')),
      variant('lamp:off-again', 'lamp', 'Closing time', 'off', '{a} clicked off the lamp and glared outside at the moon for continuing to freelance.',
        line(0, 'Lights out. Business is closed.'), line(0, 'Put a shade on, you nosy outdoor lamp.')),
      variant('lamp:dispute-on', 'lamp', 'I can still see you', 'dispute-on', '{a} asked for darkness. {b} flipped the light back on and stared until the room felt cramped.',
        line(0, 'Darkness is dignified and flattering.'), line(1, 'I prefer to see who is plotting.'), line(0, 'Then turn the lamp back off.')),
      variant('lamp:dispute-off', 'lamp', 'Something to imagine', 'dispute-off', '{a} wanted the light on. {b} killed the switch and left {a} to brood by memory.',
        line(0, 'I was admiring myself.'), line(1, 'Now you can admire the memory.'), line(0, 'May the dust find your good side.'))
    ] },
  { kind: 'musicbox', title: 'An almost musical duet', propKind: 'musicbox', minActors: 2,
    requirements: 'Two awake neighbours near a music box, with at least one who enjoys a performance.',
    variants: [
      variant('musicbox:duet', 'dance', 'Two parts, neither correct', 'pair', '{a} and {b} sang two completely different funeral dirges at once. Neither stopped for the music box.',
        line(0, 'Take the high harmony.'), line(1, 'I am four inches tall.'), line(0, 'Stand on your dignity and scream.')),
      variant('musicbox:encore', 'dance', 'The unsolicited encore', 'pair', '{a} took a dramatic bow. {b} mistook it for a death scene and started the funeral march.',
        line(0, 'That concludes my final number.'), line(1, 'One, two, three…'), line(0, 'Stop playing. I am only pretending to perish.')),
      variant('musicbox:tempo', 'dance', 'A disagreement in waltz time', 'pair', '{a} waltzed to the music box. {b} marched strictly to the sound of its own resentment.',
        line(0, 'Stay on the beat with me.'), line(1, 'I am keeping time for my grudge.'), line(0, 'You are rushing the chorus.')),
      variant('musicbox:audition', 'dance', 'The audition', 'pair', '{a} and {b} auditioned for the music box. It snapped its own lid shut in self-defence.',
        line(0, 'We can also perform a slow death.'), line(1, 'We just proved we should mime.'), line(0, 'Quick, clap before it calls the hinges.'))
    ] },
  { kind: 'yarn', title: 'A question of ownership', propKind: 'yarn', minActors: 2,
    requirements: 'Two awake neighbours near yarn. At least one must fancy the yarn or a little trouble.',
    variants: [
      variant('yarn:ends', 'tug', 'Both ends belong to someone', 'pair', '{a} claimed one end of the yarn. {b} claimed the other. Both agreed the middle deserved cutting.',
        line(0, 'This end belongs to me.'), line(1, 'Then stop dragging my end into your drama.'), line(0, 'We shall bisect the middle and call it justice.')),
      variant('yarn:rope', 'tug', 'An extremely short expedition', 'pair', '{a} and {b} staged a bitter tug of war across three inches of varnished wood.',
        line(0, 'Surrender your ground.'), line(1, 'There is no ground left.'), line(0, 'Then surrender your stitches.')),
      variant('yarn:knot', 'tug', 'A shared bad idea', 'pair', '{a} and {b} pulled the knot so tight it began looking like a permanent marriage.',
        line(0, 'Pull harder. It will give in.'), line(1, 'It is getting tighter between us.'), line(0, 'Do not make this romantic.')),
      variant('yarn:inheritance', 'tug', 'The string succession', 'pair', '{a} willed the yarn to {b}, then tightened its grip on the estate.',
        line(0, 'You may inherit this when I die.'), line(1, 'You are immortal.'), line(0, 'Exactly. Enjoy the paperwork.'))
    ] },
  { kind: 'mirror', title: 'Consulting the reflection', propKind: 'mirror', minActors: 1,
    requirements: 'An awake resident drawn to the mirror within two spaces of it.',
    variants: [
      variant('mirror:approval', 'mirror', 'The approval process', 'solo', '{a} asked the mirror for brutal honesty and immediately looked away in disgust.',
        line(0, 'Give me the unvarnished truth.'), line(0, 'Rude. I meant flattering varnish.')),
      variant('mirror:rehearsal', 'mirror', 'A difficult role', 'solo', '{a} practised looking innocent in the mirror until the glass looked embarrassed.',
        line(0, 'I have never seen that missing toe.'), line(0, 'No. Too convincing. Try looking guilty.')),
      variant('mirror:witness', 'mirror', 'An independent assessment', 'pair', '{a} admired its posture. {b} offered condolences to the cracked mirror.',
        line(0, 'Would you say I have haunting presence?'), line(1, 'You certainly refuse to leave.'), line(0, 'I shall take that as a yes.')),
      variant('mirror:double', 'mirror', 'Two against one', 'pair', '{a} introduced its reflection to {b}. The two of them immediately outvoted {b}.',
        line(0, 'Finally, somebody on my level.'), line(1, 'That is just your own face.'), line(0, 'We both resent the tone.'))
    ] },
  { kind: 'bowl', title: 'Table manners', propKind: 'bowl', minActors: 1,
    requirements: 'An awake resident near the bowl. Real snacks rest with the existing bowl refill timer.',
    variants: [
      variant('bowl:portion', 'meal', 'A generous portion', 'solo', '{a} carefully divided the snack into two equal portions and executed both.',
        line(0, 'One portion for now. One for mourning.'), line(0, 'I am grieving already.')),
      variant('bowl:sharing', 'meal', 'A lesson in sharing', 'pair', '{a} offered {b} the bigger crumb, then checked that the shelf had seen the sacrifice.',
        line(0, 'Please. Take the larger half.'), line(1, 'Are you finally dying?'), line(0, 'No. I am trying manners. They itch.')),
      variant('bowl:cutlery', 'meal', 'The correct small fork', 'pair', '{a} and {b} argued over proper cutlery until the crumb looked uncomfortably close to escaping.',
        line(0, 'Which fork is for emergency snacks?'), line(1, 'We have stubby mitts, not forks.'), line(0, 'Barbaric. Pass the bowl.')),
      variant('bowl:empty', 'meal', 'The invisible course', 'empty', '{a} stared into the empty bowl and delivered a solemn eulogy for dinner.',
        line(0, 'Beautifully staged.'), line(0, 'An ambitious lack of food.')),
      Object.assign(variant('bowl:toothy', 'meal', 'Gentle is expensive', 'pair', '{a} passed a crumb to {b} while visibly fighting every instinct in its jaw.',
        line(0, 'Take it quickly. With caution.'), line(1, 'Why are your teeth shaking?'), line(0, 'Generosity takes concentration.')), {traits:['feral','bitey']}),
      Object.assign(variant('bowl:attached', 'meal', 'A reasonable hostage', 'pair', '{a} shared half a crumb with {b} and immediately began timing how long {b} stayed.',
        line(0, 'Half for you. Half for me.'), line(1, 'And once we finish?'), line(0, 'Must every meal include an escape route?')), {traits:['clingy','martyr']})
    ] },
  { kind: 'phone', title: 'A very local call', propKind: 'phone', minActors: 1,
    requirements: 'An awake gossip or sociable resident near the phone. An actual nearby listener may join.',
    variants: [
      variant('phone:operator', 'phone', 'The operator', 'solo', '{a} dialled the dead phone to demand an explanation from whoever invented gravity.',
        line(0, 'Connect me to management.'), line(0, 'Still dead. Typical service.')),
      variant('phone:hold', 'phone', 'On hold', 'solo', '{a} put the unplugged phone on hold and sighed like an overworked undertaker.',
        line(0, 'I have another call coming in.'), line(0, 'Equally imaginary, but far more tragic.')),
      variant('phone:gossip', 'phone', 'A confidential broadcast', 'pair', '{a} whispered a scandal into the unplugged receiver. {b}, standing two inches away, heard every syllable.',
        line(0, 'This stays strictly between us.'), line(1, 'You are whispering into plastic.'), line(0, 'An appalling breach of privacy.')),
      variant('phone:reference', 'phone', 'Say it where I can hear', 'pair', '{a} asked {b} for a glowing reference over the dead phone. The answer arrived crystal clear.',
        line(0, 'Tell the line my best quality.'), line(1, 'You are easy to step over.'), line(0, 'Say something flattering from further away.'))
    ] },
  { kind: 'pair', title: 'Neighbourly business', propKind: null, minActors: 2,
    requirements: 'Two awake residents within two spaces on the same row. Mood, compatibility and a remembered disagreement choose the scene.',
    variants: [
      variant('pair:comfort-tea', 'comfort', 'The imaginary cup', 'comfort', '{a} sat beside {b} and served an imaginary cup of condolence tea.',
        line(0, 'I brought you something warm.'), line(1, 'There is no cup here.'), line(0, 'Good. Nothing to shatter.')),
      variant('pair:comfort-silence', 'comfort', 'Quietly, for once', 'comfort', '{a} sat beside {b} in total silence. Neither even tried to measure the other for a box.',
        line(0, 'I can sit beside you quietly.'), line(1, 'That sounds suspicious.'), line(0, 'Consider it a rare mercy.')),
      variant('pair:argument-border', 'argument', 'A border dispute', 'argument', '{a} and {b} fought over a single inch of shelf dust. Neither conquered the inch.',
        line(0, 'Your seam is trespassing.'), line(1, 'I am only resting my underside.'), line(0, 'Your underside is deeply provocative.')),
      variant('pair:argument-breath', 'argument', 'The volume of breathing', 'argument', '{a} formally asked {b} to exist at a lower volume. {b} remained loudly seated.',
        line(0, 'Must you sit so loudly?'), line(1, 'I am not even moving.'), line(0, 'Then stop radiating.')),
      variant('pair:makeup-crumb', 'makeup', 'A crumb between parties', 'makeup', '{a} and {b} called a truce over the inch of shelf. The larger grudges stayed neatly filed.',
        line(0, 'Perhaps I overstated the border crisis.'), line(1, 'Perhaps I did breathe toward your side.'), line(0, 'We shall blame the crumb and move on.')),
      variant('pair:makeup-weather', 'makeup', 'A smaller apology', 'makeup', '{a} offered {b} a reluctant apology small enough to fit between two toes.',
        line(0, 'About yesterday. The shelf was draughty.'), line(1, 'We are indoors with no windows.'), line(0, 'Fine. Then I may simply be sorry.')),
      Object.assign(variant('pair:comfort-toothy', 'comfort', 'Safe side', 'comfort', '{a} offered {b} a shoulder while keeping its teeth pointed politely away.',
        line(0, 'You may lean against me.'), line(1, 'Which side bites less?'), line(0, 'For you? I am aiming for neither.')), {traits:['feral','bitey','spiteful']}),
      Object.assign(variant('pair:comfort-clingy', 'comfort', 'A short forever', 'comfort', '{a} offered {b} a minute of quiet company and immediately braced for abandonment.',
        line(0, 'Sit with me for one minute.'), line(1, 'And then I may leave?'), line(0, 'Let us not ruin the minute with realism.')), {traits:['clingy','martyr']}),
      Object.assign(variant('pair:comfort-old', 'comfort', 'The slow emergency', 'comfort', '{a} settled beside {b}. For two immortals, forever briefly looked manageable.',
        line(0, 'Take your time feeling miserable.'), line(1, 'What if it lasts forever?'), line(0, 'I have no other appointments.')), {traits:['ancient','nihilist','terminal','undertaker']}),
      Object.assign(variant('pair:comfort-watchful', 'comfort', 'Mutual surveillance', 'comfort', '{a} kept watch beside {b}, turning pure paranoia into a night shift.',
        line(0, 'Close your eyes. I will watch the room.'), line(1, 'You do not mind?'), line(0, 'I distrust the curtains anyway. Rest.')), {traits:['paranoid','cryptid','unblinking']}),
      Object.assign(variant('pair:makeup-theatrical', 'makeup', 'A smaller audience', 'makeup', '{a} apologised to {b} without once slipping into a monologue about its own tragic childhood.',
        line(0, 'I was cruel. You wasted my best material.'), line(1, 'Try it again, without the encore.'), line(0, 'I was cruel. You did not deserve it.')), {traits:['theatrical','narcissist','influencer']})
    ] }
];

export const SHELF_SCENE_BY_KIND = Object.fromEntries(SHELF_SCENES.map(scene => [scene.kind, scene]));
export const SHELF_SCENE_VARIANTS = Object.fromEntries(SHELF_SCENES.flatMap(scene => scene.variants.map(item => [item.id, { ...item, kind: scene.kind }])));
