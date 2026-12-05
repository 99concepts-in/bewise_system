/**
 * @module   prototype/consultant-app/data/books
 * @owner    CONSULTANT
 * Purpose:  The starter knowledge base (owner 2026-12-01: "a knowledgebase where he can add books… our knowledge to take
 *           decisions from, and we show the reference when we give a remedy suggestion").
 *           Passages are short summaries IN OUR OWN WORDS of where each flower sits in Dr Edward Bach's writing, grouped the way
 *           he grouped them (The Twelve Healers and Other Remedies, 1936: seven groups). They are not quotations. Jitendra
 *           Khimlani can delete these and upload his own books (PDF or text); uploaded books are cut into passages the same way.
 */
/** `image`: the photo this passage was read from (owner 2026-12-05: "add images in the knowledge base"). */
export interface Passage { id: string; section: string; page?: number; text: string; flowers: string[]; image?: string }
/** A photo in the knowledge base: a page of a book, a chart, a handwritten note. `src` is a compressed JPEG data URL. */
export interface KbImage { id: string; src: string; caption?: string; w: number; h: number }
export interface Book { id: string; title: string; author: string; year?: number; kind: 'starter' | 'notes' | 'upload' | 'photos'; note?: string; addedAt: number; passages: Passage[]; file?: string; images?: KbImage[] }

const P = (id: string, section: string, flowers: string[], text: string): Passage => ({ id, section, flowers, text })

const TWELVE: Passage[] = [
  // Fear
  P('th-rr', 'Fear', ['Rock Rose'], 'Rock Rose is for terror and panic: a sudden fright, an emergency, a moment when fear takes over completely, for the person or for those around them.'),
  P('th-mi', 'Fear', ['Mimulus'], 'Mimulus is for fear of known, everyday things: illness, pain, being alone, the dark, speaking up, money. The person is often quiet and shy and keeps these fears to themselves.'),
  P('th-cp', 'Fear', ['Cherry Plum'], 'Cherry Plum is for the fear of losing control of the mind, of doing something one would never want to do; a feeling of being close to breaking point.'),
  P('th-as', 'Fear', ['Aspen'], 'Aspen is for vague fears with no reason the person can name: a sense of dread or foreboding, often worse at night, that they find hard to explain to anyone.'),
  P('th-rc', 'Fear', ['Red Chestnut'], 'Red Chestnut is for anxious worry for other people: always expecting something bad to happen to loved ones, unable to stop fearing for them.'),
  // Uncertainty
  P('th-ce', 'Uncertainty', ['Cerato'], 'Cerato is for those who doubt their own judgement and keep asking others what to do, even when they already know; low confidence in their own inner voice.'),
  P('th-sc', 'Uncertainty', ['Scleranthus'], 'Scleranthus is for indecision between two choices, swinging from one to the other; moods that go up and down; finding it hard to settle.'),
  P('th-ge', 'Uncertainty', ['Gentian'], 'Gentian is for discouragement after a setback: losing heart when things go wrong even though progress is being made; easily disheartened, sadness with a known cause.'),
  P('th-go', 'Uncertainty', ['Gorse'], 'Gorse is for hopelessness: having given up, believing nothing more can help, going along with suggestions without real hope.'),
  P('th-ho', 'Uncertainty', ['Hornbeam'], 'Hornbeam is for the tired feeling of not being able to face the day, the Monday-morning heaviness, a weariness that lifts once one gets started.'),
  P('th-wo', 'Uncertainty', ['Wild Oat'], 'Wild Oat is for being unsure of the direction of life: ambitious and capable, yet unable to find a calling; restless and dissatisfied with the path.'),
  // Not sufficient interest in present circumstances
  P('th-cl', 'Not enough interest in the present', ['Clematis'], 'Clematis is for daydreaming, living in hopes of the future rather than the present; drowsy, absent-minded, not quite here.'),
  P('th-hs', 'Not enough interest in the present', ['Honeysuckle'], 'Honeysuckle is for living in the past: homesickness, nostalgia, missing how things were, grief for what has gone that keeps the person from the present.'),
  P('th-wr', 'Not enough interest in the present', ['Wild Rose'], 'Wild Rose is for resignation and apathy: accepting whatever comes without effort to change it; a quiet, flat lack of interest.'),
  P('th-ol', 'Not enough interest in the present', ['Olive'], 'Olive is for exhaustion of body and mind after long strain or effort: completely drained, no energy left, everything feels like hard work.'),
  P('th-wc', 'Not enough interest in the present', ['White Chestnut'], 'White Chestnut is for persistent unwanted thoughts going round and round: overthinking, mental arguments, a busy mind that keeps the person awake.'),
  P('th-mu', 'Not enough interest in the present', ['Mustard'], 'Mustard is for deep gloom or sadness that comes and goes for no clear reason, like a dark cloud; low and heavy without knowing why.'),
  P('th-cb', 'Not enough interest in the present', ['Chestnut Bud'], 'Chestnut Bud is for not learning from experience: repeating the same mistakes, the same patterns, without seeing it.'),
  // Loneliness
  P('th-wv', 'Loneliness', ['Water Violet'], 'Water Violet is for quiet, capable, private people who prefer to be alone; they can seem proud or distant, and loneliness can follow.'),
  P('th-im', 'Loneliness', ['Impatiens'], 'Impatiens is for impatience and irritability: quick in thought and action, frustrated by slowness, preferring to work alone; quick to anger but quick to calm.'),
  P('th-he', 'Loneliness', ['Heather'], 'Heather is for those who cannot bear being alone and need someone to talk to about their troubles; self-absorbed in their worries, lonely, seeking company.'),
  // Over-sensitive to influences and ideas
  P('th-ag', 'Over-sensitive to influences', ['Agrimony'], 'Agrimony is for hidden worry behind a cheerful face: avoiding arguments, keeping peace at any cost, hiding inner torment and restlessness from others.'),
  P('th-cn', 'Over-sensitive to influences', ['Centaury'], 'Centaury is for those who cannot say no: kind, gentle, anxious to please, easily used by stronger people; insecure about their own needs.'),
  P('th-wa', 'Over-sensitive to influences', ['Walnut'], 'Walnut is for times of change and transition: a move, a new job, marriage, a birth, a loss; protection from outside influences while adjusting.'),
  P('th-hl', 'Over-sensitive to influences', ['Holly'], 'Holly is for jealousy, envy, suspicion, anger and hatred; strong feelings that come when the heart feels shut off from love.'),
  // Despondency or despair
  P('th-la', 'Despondency or despair', ['Larch'], 'Larch is for lack of confidence: expecting to fail, so not even trying, though often capable; feeling inferior to others, low self-esteem, insecurity.'),
  P('th-pi', 'Despondency or despair', ['Pine'], 'Pine is for guilt and self-blame: apologising even when not at fault, never satisfied with own effort, carrying blame for others too.'),
  P('th-el', 'Despondency or despair', ['Elm'], 'Elm is for capable people who suddenly feel overwhelmed by responsibility; the task feels too big for a while, despite being well able to do it.'),
  P('th-sw', 'Despondency or despair', ['Sweet Chestnut'], 'Sweet Chestnut is for extreme anguish, reaching the limit of what one can bear; feeling there is no way out and nothing left but despair.'),
  P('th-sb', 'Despondency or despair', ['Star of Bethlehem'], 'Star of Bethlehem is for shock and grief: after bad news, loss, an accident or a sudden fright; for the after-effects of shock, old or new.'),
  P('th-wi', 'Despondency or despair', ['Willow'], 'Willow is for resentment and bitterness: feeling life has been unfair, "why me?", blaming others, sulking, finding it hard to see the good.'),
  P('th-oa', 'Despondency or despair', ['Oak'], 'Oak is for strong, dependable people who keep going past exhaustion, never giving up, struggling on out of duty while their strength runs low.'),
  P('th-ca', 'Despondency or despair', ['Crab Apple'], 'Crab Apple is the cleansing remedy: for feeling unclean or ashamed of something about oneself, fixed on small flaws, or a feeling of needing to be cleansed.'),
  // Over-care for welfare of others
  P('th-ch', 'Over-care for others', ['Chicory'], 'Chicory is for possessive care: loving deeply but needing to be needed, wanting loved ones close, feeling hurt and unappreciated when they pull away.'),
  P('th-ve', 'Over-care for others', ['Vervain'], 'Vervain is for over-enthusiasm and strong principles: trying to convince others, unable to switch off, tense and over-stretched; restless, sleeplessness from a racing mind.'),
  P('th-vi', 'Over-care for others', ['Vine'], 'Vine is for those who need to be in charge: capable and certain, but dominating, telling others what to do rather than guiding.'),
  P('th-be', 'Over-care for others', ['Beech'], 'Beech is for criticism and intolerance: seeing faults in others, easily annoyed by small habits, wanting more understanding and tolerance.'),
  P('th-rw', 'Over-care for others', ['Rock Water'], 'Rock Water is for those who are very hard on themselves: strict self-discipline, rigid rules and high standards that deny them joy.'),
  P('th-rs', 'The rescue combination', ['Rescue Remedy', 'Star of Bethlehem', 'Rock Rose', 'Impatiens', 'Cherry Plum', 'Clematis'], 'The rescue combination of Star of Bethlehem, Rock Rose, Impatiens, Cherry Plum and Clematis is used for acute stress, shock, panic and emergencies, until calm returns.'),
]

const HEAL: Passage[] = [
  P('ht-1', 'The person, not the label', [], 'Look at the person, not at the complaint: how they feel, what they fear, how they react. The remedy is chosen for the emotional state, so two people with the same trouble may need different flowers.'),
  P('ht-2', 'Simplicity', [], 'The method is meant to be simple, so anyone can understand it. Choose for the feelings that are strongest now; as they change, the blend changes.'),
  P('ht-3', 'Layers', [], 'Feelings come in layers. Treat what shows today; older, deeper states often come up later and are met in later blends.'),
]

const NOTES: Passage[] = [
  P('bn-1', 'Making the blend', [], 'A blend holds up to 7 flowers. 2 drops of each flower (4 of Rescue) in a 30 ml bottle; taken as 4 drops, 4 times a day, for about 3 weeks.'),
  P('bn-2', 'Choosing flowers', ['White Chestnut', 'Vervain'], 'For overthinking and poor sleep, White Chestnut first; add Vervain when the mind is busy with plans and enthusiasm, not worry.'),
  P('bn-3', 'Choosing flowers', ['Mimulus', 'Aspen', 'Red Chestnut'], 'For anxiety, ask: do you know what you fear? A known fear is Mimulus; a fear with no name is Aspen; fear for family is Red Chestnut.'),
  P('bn-4', 'Follow-up', [], 'Ask in the follow-up what felt lighter and what still feels the same. Keep flowers for what remains, drop the ones whose state has passed.'),
  P('bn-5', 'Grief', ['Star of Bethlehem', 'Honeysuckle', 'Walnut'], 'For grief: Star of Bethlehem for the shock of the loss, Honeysuckle when the mind keeps going back, Walnut when life must change around the loss.'),
  P('bn-6', 'Taking it regularly', [], 'Drops taken regularly matter more than a perfect blend. If the client forgets often, remind gently and link the drops to meals or waking.'),
]

const SEEN = Date.UTC(2026, 10, 1)
export const STARTER_BOOKS: Book[] = [
  { id: 'twelve-healers', title: 'The Twelve Healers and Other Remedies', author: 'Edward Bach', year: 1936, kind: 'starter', note: 'Summarised in our words, grouped as Bach grouped the 38 flowers', addedAt: SEEN, passages: TWELVE },
  { id: 'heal-thyself', title: 'Heal Thyself', author: 'Edward Bach', year: 1931, kind: 'starter', note: 'Key ideas, summarised in our words', addedAt: SEEN, passages: HEAL },
  { id: 'bewise-notes', title: 'BeWise practice notes', author: 'Jitendra Khimlani', kind: 'notes', note: 'How we prepare and choose blends', addedAt: SEEN, passages: NOTES },
]
