// Expert-coordinator starter templates. Everything here is editable by the couple.
const TASK_STATUSES = ['Not Started', 'Ongoing', 'Waiting on Someone', 'Done', 'Cancelled'];
const TASK_CATEGORIES = ['Planning', 'Budget', 'Venue', 'Suppliers', 'Guests', 'Attire & Beauty', 'Ceremony', 'Reception', 'Stationery & DIY', 'Legal & Documents', 'Day-of', 'After the Wedding'];
const RSVP = ['Not Yet Invited', 'Invited', 'Attending', 'Declined', 'No Reply'];
const SIDES = ['Bride', 'Groom', 'Both'];
const GUEST_CATEGORIES = ['Family', 'Relatives', 'Friends', 'Work', 'Church', 'Sponsors', 'Entourage', 'Plus One', 'Kids'];
const SUPPLIER_TYPES = ['Venue', 'Catering', 'Coordinator', 'Photo & Video', 'Hair & Makeup', 'Attire', 'Flowers & Decor', 'Lights & Sounds', 'Band / DJ', 'Host / Emcee', 'Cake & Desserts', 'Food Cart / Station', 'Coffee / Drinks', 'Photobooth', 'Video Guestbook', 'Live Painter', 'Fireworks', 'Invitations & Prints', 'Souvenirs', 'Rings', 'Transportation', 'Accommodation', 'Church / Officiant', 'Other'];
const SUPPLIER_STATUS = ['Inquiring', 'Shortlisted', 'Booked', 'Cancelled'];
const MOP = ['Cash', 'Bank Transfer', 'E-wallet', 'Card', 'Cash / E-wallet / Bank Transfer', 'Check'];
const TIMELINE_LANES = ['Couple', 'Family', 'Coordinator', 'Entourage', 'Guests', 'Hair & Makeup', 'Food', 'Suppliers', 'Program'];
const ENTOURAGE_GROUPS = ['Officiant', 'Best Man', 'Maid / Matron of Honor', 'Parents of the Groom', 'Parents of the Bride', 'Principal Sponsors', 'Secondary Sponsor - Veil', 'Secondary Sponsor - Cord', 'Secondary Sponsor - Candle', 'Groomsmen & Bridesmaids', 'Bible Bearer', 'Ring Bearer', 'Coin Bearer', 'Flower Girls', 'Other'];

const CALM_TIPS = [
  'Done is better than perfect. Your guests will remember how they felt, not the napkin color.',
  'Pick three things that matter most to you both. Let the rest be "good enough".',
  'Take a planning-free day every week. The wedding will still be there tomorrow.',
  'Delegate one task today. People who love you want to help.',
  'Breathe in for 4, hold for 4, out for 6. Then tackle just the next small step.',
  'Every booked supplier is one less thing to think about. Celebrate the small wins.',
  'Your budget is a plan, not a judgment. Adjusting it is part of planning.',
  'If it rains, it\'s good luck. If something goes wrong, it becomes a story.',
  'Remember why you started: it\'s a marriage, not just a wedding.',
  'Eat, sleep, drink water. A rested couple makes better decisions.'
];

const BUDGET_SPLIT = [
  ['Venue & Reception', 30], ['Food & Drinks', 14], ['Photo & Video', 10], ['Attire & Beauty', 9], ['Decor & Flowers', 8],
  ['Music & Entertainment', 6], ['Rings', 4], ['Gifts & Souvenirs', 4], ['Booths & Extras', 3], ['Stationery & Invitations', 2],
  ['Accommodation & Transport', 3], ['Legal & Church Fees', 2], ['Buffer (Emergency)', 5],
  ['Personal Expenses', 0], ['Other Expenses', 0]
];

// [title, category, daysBeforeWedding]
const MASTER_TASKS = [
  ['Set your total budget and who is contributing', 'Budget', 365],
  ['Draft the first guest list (rough headcount)', 'Guests', 360],
  ['Choose your wedding date and backup date', 'Planning', 355],
  ['Visit and book the ceremony venue', 'Venue', 340],
  ['Visit and book the reception venue', 'Venue', 335],
  ['Book coordinator / on-the-day coordinator', 'Suppliers', 320],
  ['Book photographer & videographer', 'Suppliers', 300],
  ['Book caterer (schedule food tasting)', 'Suppliers', 290],
  ['Attend a wedding fair to compare suppliers', 'Suppliers', 280],
  ['Choose your entourage and ask them', 'Planning', 270],
  ['Pick your motif, colors and theme', 'Planning', 260],
  ['Book hair & makeup artist', 'Attire & Beauty', 240],
  ['Book band / DJ and host', 'Suppliers', 230],
  ['Schedule prenup / engagement shoot', 'Planning', 210],
  ['Start looking for wedding attire', 'Attire & Beauty', 200],
  ['Meet the families (e.g., pamamanhikan)', 'Planning', 190],
  ['Launch save-the-date / wedding website', 'Stationery & DIY', 180],
  ['Book flowers & decor stylist', 'Suppliers', 170],
  ['Book photobooth / interactive booths', 'Suppliers', 160],
  ['Buy wedding rings', 'Attire & Beauty', 150],
  ['Book accommodation for couple & entourage', 'Planning', 140],
  ['Prepare attire guide for entourage & guests', 'Attire & Beauty', 130],
  ['Design invitations', 'Stationery & DIY', 120],
  ['Plan souvenirs and gifts for sponsors & entourage', 'Stationery & DIY', 110],
  ['Attend pre-marriage seminar / counseling', 'Legal & Documents', 100],
  ['Gather documents for marriage license', 'Legal & Documents', 95],
  ['Send invitations and RSVP codes', 'Guests', 90],
  ['Finalize ceremony readings, vows and songs', 'Ceremony', 75],
  ['Plan reception program, games and prizes', 'Reception', 70],
  ['First attire fitting', 'Attire & Beauty', 60],
  ['Apply for marriage license', 'Legal & Documents', 60],
  ['Follow up guests who haven\'t replied', 'Guests', 45],
  ['Send song list to band / DJ', 'Reception', 35],
  ['Final attire fitting', 'Attire & Beauty', 30],
  ['Submit final headcount to caterer & venue', 'Guests', 21],
  ['Finish seating plan', 'Reception', 18],
  ['Confirm every supplier: arrival time, contact, balance due', 'Suppliers', 14],
  ['Send on-the-day timeline to suppliers & entourage', 'Day-of', 10],
  ['Prepare envelopes for final payments and tips', 'Budget', 7],
  ['Pack emergency kit and bride/groom bags', 'Day-of', 5],
  ['Print day-of checklists from Wedstra', 'Day-of', 3],
  ['Rehearsal with entourage', 'Ceremony', 2],
  ['Rest, hydrate and hand everything to your coordinator', 'Day-of', 1],
  ['Return rentals and collect refundable bonds', 'After the Wedding', -5],
  ['Send thank-you messages to guests & suppliers', 'After the Wedding', -14],
  ['Leave reviews for your suppliers', 'After the Wedding', -21]
];

// [offsetMinutesFromCeremony, title, lane]
const OTD_TEMPLATE = [
  [-300, 'Wake up, light breakfast', 'Couple'], [-285, 'Suppliers early ingress (decor, lights & sounds)', 'Suppliers'],
  [-270, 'Hair & makeup starts (bride, then entourage)', 'Hair & Makeup'], [-240, 'Crew meal (breakfast)', 'Food'],
  [-180, 'Photographer arrives - details & prep shots', 'Suppliers'], [-150, 'Groom & groomsmen dressing', 'Couple'],
  [-120, 'Bride dressing, family photos at prep room', 'Couple'], [-90, 'Coordinator checks ceremony area & sound', 'Coordinator'],
  [-60, 'Entourage assembles at ceremony venue', 'Entourage'], [-45, 'Guests arrive, ushers guide seating', 'Guests'],
  [-200, 'Delivery of flowers for the entourage', 'Suppliers'], [-110, 'Call time of family (both sides) for pictorial', 'Family'], [-100, 'Bridal car call time (flower installation)', 'Suppliers'],
  [-15, 'Processional line-up, flowers & symbols distribution', 'Coordinator'], [-5, 'Best Man checks he has the rings', 'Entourage'], [0, 'Ceremony starts', 'Program'], [55, 'Family photos at the altar (see photo list)', 'Program'],
  [60, 'Recessional - bubbles & wands for the exit', 'Program'], [100, 'Couple retouch & meal', 'Couple'], [90, 'Cocktail hour, booths open', 'Guests'],
  [120, 'Reception doors open, guests seated', 'Guests'], [135, 'Grand entrance of the couple', 'Program'],
  [150, 'Dinner is served', 'Food'], [195, 'Speeches & toasts', 'Program'], [215, 'Cake cutting & first dance', 'Program'],
  [230, 'Games & raffle', 'Program'], [270, 'Party & dancing', 'Program'], [330, 'Send-off / fireworks', 'Program'],
  [345, 'Collect gifts, envelopes & personal items', 'Family'], [360, 'Supplier egress & final payments', 'Coordinator']
];

const CHECKLIST_TEMPLATES = [
  { name: 'Emergency Kit', items: ['Safety pins & sewing kit', 'Double-sided fashion tape', 'Pain relievers & antacids', 'Band-aids & blister pads', 'Stain remover pen', 'Tissues & wet wipes', 'Phone chargers & power bank', 'Mints & breath spray', 'Deodorant', 'Umbrella', 'Snacks & water bottles', 'Small scissors', 'Lint roller', 'Extra hairpins & hairspray'] },
  { name: 'Bring to the Venue', items: ['Wedding rings', 'Marriage license & documents', 'Vows (printed)', 'Final payment envelopes', 'Tips envelopes for crew', 'Guestbook & pens', 'Souvenirs / giveaways', 'Sponsor gifts', 'Welcome sign & easels', 'Cake knife & toasting glasses', 'Printed day-of checklists'] },
  { name: 'Bride\'s Bag', items: ['Gown & veil', 'Shoes (ceremony + reception)', 'Undergarments', 'Jewelry', 'Touch-up makeup', 'Perfume', 'Robe for prep', 'Change of clothes'] },
  { name: 'Groom\'s Bag', items: ['Suit / barong', 'Shoes & socks', 'Belt / cufflinks', 'Boutonniere', 'Grooming kit', 'Change of clothes'] },
  { name: 'Supplier Survival Kit', items: ['Water bottles', 'Snacks', 'Fans', 'Thank-you cards', 'Extension cords'] }
];

const newMember = (o = {}) => ({ id: uid('e'), name: '', role: '', side: '', duty: '', contact: '', proxy: '', mealB: false, mealL: false, mealD: false, room: '', notes: '', order: S.entourage.length + 1, ...o });

function seedFromTemplates({ withTasks = true } = {}) {
  const st = S.setup;
  if (!S.people.length) {
    S.people = [
      { id: uid('p'), name: st.partner1 || 'Partner 1', role: 'Couple' },
      { id: uid('p'), name: st.partner2 || 'Partner 2', role: 'Couple' },
      { id: uid('p'), name: 'Maid of Honor', role: 'Entourage' },
      { id: uid('p'), name: 'Best Man', role: 'Entourage' },
      { id: uid('p'), name: 'Coordinator', role: 'Supplier' },
      { id: uid('p'), name: 'Family', role: 'Family' }
    ];
  }
  if (!S.budget.categories.length) {
    S.budget.categories = BUDGET_SPLIT.map(([name, p]) => ({ id: uid('c'), name, expected: Math.round((num(st.budget) * p) / 100) }));
  }
  if (withTasks && !S.tasks.length) {
    const couple = S.people.filter(p => p.role === 'Couple').map(p => p.id);
    let catchUp = 0;
    S.tasks = MASTER_TASKS.map(([title, category, d], i) => {
      let due = st.weddingDate ? addDays(st.weddingDate, -d) : '';
      // joined late? early-stage tasks whose date already passed get no date instead of piling up as "overdue"
      if (due && due < todayISO()) { due = ''; catchUp++; }
      return { id: uid('t'), title, category, due, status: 'Not Started', assignee: couple[i % 2] || '', priority: d < 30 && d > 0 ? 'High' : 'Normal', notes: '', createdAt: todayISO() };
    });
    S.ui.catchUp = catchUp;
  }
  if (!S.timeline.length) {
    const base = st.ceremonyTime || '15:00';
    const [h, m] = base.split(':').map(Number);
    S.timeline = OTD_TEMPLATE.map(([off, title, lane]) => {
      let t = h * 60 + m + off; t = ((t % 1440) + 1440) % 1440;
      const lead = lane === 'Coordinator' || lane === 'Suppliers' || lane === 'Guests' || lane === 'Food' ? 'coord' : /bride dressing|hair & makeup/i.test(title) ? 'moh' : /groom & groomsmen|best man/i.test(title) ? 'bm' : lane === 'Family' ? 'family' : '';
      return { id: uid('o'), time: String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'), title, lane, lead, location: '', notes: '' };
    });
  }
  if (!S.entourage.length) {
    const base = [['Officiant', ''], ['Best Man', 'Groom'], ['Maid of Honor', 'Bride'], ['Parents of the Groom', 'Groom'], ['Parents of the Groom', 'Groom'], ['Parents of the Bride', 'Bride'], ['Parents of the Bride', 'Bride'], ['Principal Sponsor', 'Groom'], ['Principal Sponsor', 'Bride'], ['Groomsman', 'Groom'], ['Groomsman', 'Groom'], ['Bridesmaid', 'Bride'], ['Bridesmaid', 'Bride'], ['Ring Bearer', 'Groom'], ['Flower Girl', 'Bride']];
    S.entourage = base.map(([role, side], i) => newMember({ role, side, order: i + 1 }));
  }
  if (!S.checklists.length) {
    S.checklists = [...CHECKLIST_TEMPLATES.map(c => ({ ...c, for: LEAD_FOR_TEMPLATE[c.name] || '' })), ...MORE_CHECKLISTS].map(c => ({ id: uid('k'), name: c.name, for: c.for || '', items: c.items.map(t => ({ id: uid('i'), text: t, done: false, assignee: '' })) }));
  }
  seedDayOf();
}

// ===== Day-of & entourage templates (from a real coordinator's file) =====
const LEADS = [['coord', 'Coordinator'], ['moh', 'Maid of Honor'], ['bm', 'Best Man'], ['couple', 'Couple'], ['family', 'Family']];
const leadName = (k) => (LEADS.find(l => l[0] === k) || [, ''])[1];
const DEFAULT_ROLES = ['Officiant', 'Best Man', 'Maid of Honor', 'Matron of Honor', 'Parents of the Groom', 'Parents of the Bride', 'Principal Sponsor', 'Secondary Sponsor - Veil', 'Secondary Sponsor - Cord', 'Secondary Sponsor - Candle', 'Groomsman', 'Bridesmaid', 'Bible Bearer', 'Ring Bearer', 'Coin Bearer', 'Flower Girl', 'Little Bride', 'Little Groom', 'Family'];
const DEFAULT_DUTIES = ['Usher - guides guests to seats', 'Registration & guest book', 'Souvenir distribution', 'Gift & money envelope table', 'Keeps the rings', 'Holds bride\'s bag & emergency kit', 'Assists the bride (gown, veil, retouch)', 'Assists the groom', 'Fans / wands distribution', 'Calls people for family photos', 'Money dance helper', 'Bubble machine for the exit', 'Hands over final payments', 'Takes care of the kids entourage'];
const MOH_ROLES = ['Maid of Honor', 'Matron of Honor'];
const BM_ROLES = ['Best Man'];
const PREFS_TEMPLATE = ['Pictorial (prep shoot)', 'Gift giving to each other', 'Gift giving to entourage (abay)', 'Gift giving to parents / family', 'Family picture', 'Reading of wedding vows', 'Interview (for video)', 'Robe shoot / creative attire', 'Boxer shoot / creative attire (groom side)', 'Allowed to see each other during prep', 'Empty ballroom shoot'];
const LOCATION_TYPES = ['Preparation area / Hotel', 'Ceremony / Church', 'Reception'];
const PHOTO_TEMPLATE = ['Couple and pastor or priest', 'Couple', 'Couple with parents and siblings of the groom (immediate family)', 'Couple with parents, siblings and their partners & kids (groom)', 'Couple with all relatives of the groom', 'Both sets of parents', 'Couple with parents and siblings of the bride (immediate family)', 'Couple with parents, siblings and their partners & kids (bride)', 'Couple with all relatives of the bride', 'Couple with all principal sponsors', 'Couple with all entourage (abay)', 'Couple with best man and maid of honor', 'Couple with the kids entourage', 'Couple with friends of the bride', 'Couple with friends of the groom', 'Couple with work friends'];
const FLOWER_TEMPLATE = ['Couple', 'Parents', 'Maid of Honor / Best Man', 'Principal Sponsors', 'Bridesmaids / Groomsmen', 'Secondary Sponsors (veil, cord, candle)', 'Flower Girls', 'Bearers (bible, coin, ring)', 'Little Bride / Little Groom', 'Bridal Car', 'Petals'];
const INSTRUCTION_SECTIONS = ['Prep', 'Ceremony', 'Reception', 'After the party'];
const INSTRUCTION_SAMPLES = [
  ['Prep', 'The bride and groom should not see each other before the ceremony.', 'coord'],
  ['Prep', 'After the prep photoshoot, hand the wedding rings to the Best Man.', 'bm'],
  ['Prep', 'Entourage gifts are in the labeled box - give it to the couple for distribution.', 'coord'],
  ['Prep', 'Bring all wedding essentials to the ceremony: bubble machines, wands and fans.', 'coord'],
  ['Prep', 'Bring food containers for leftovers.', 'family'],
  ['Ceremony', 'Distribute fans to the guests before the processional.', 'coord'],
  ['Ceremony', 'Hand the candles to the church marshals and collect them after the ceremony.', 'coord'],
  ['Ceremony', 'Ask the bridal car to stay until the bride starts to walk.', 'coord'],
  ['Ceremony', 'Give the bubble machines to the Maid of Honor and Best Man for the couple\'s exit.', 'coord'],
  ['Ceremony', 'Ask the stylist to bring the ceremony flowers to the reception.', 'coord'],
  ['Reception', 'At registration, hand out souvenir claim stubs.', 'coord'],
  ['Reception', 'Place money-dance envelopes with pins and 5 ballpens on each guest table.', 'moh'],
  ['Reception', 'Ask the principal sponsors which cocktails they would like served.', 'coord'],
  ['Reception', 'Note guests with dietary needs and tell the caterer (e.g., no pork, seafood allergy).', 'coord']
];
const MORE_CHECKLISTS = [
  { name: 'Bride Essentials (Prep)', for: 'moh', items: ['Wedding gown', 'Petticoat', 'Veil', 'Shoes', 'Accessories', 'Bridal bouquet', 'Handkerchief', 'Perfume', 'White pouch', 'Robe', 'Engagement ring', 'Slippers', 'Garter', 'Steamer for gown', 'Mini fan', 'Tumbler with straw', 'Tissue'] },
  { name: 'Groom Essentials (Prep)', for: 'bm', items: ['Coat / barong', 'Long sleeves & tie', 'Pants', 'Shoes & socks', 'Boutonniere', 'Watch', 'Belt', 'Perfume', 'Handkerchief', 'Written vows', 'Gift to the bride (with message)'] },
  { name: 'Ceremony Essentials', for: 'coord', items: ['Wedding rings', 'Veil for secondary sponsor', 'Cord', 'Candles & matches', 'Unity candles (Christian)', 'Bible', 'Arras & holder', 'Pillows for coin and ring', 'Safety pins', 'Ribbon wands', 'Offertory / love gift for officiant', 'Communion elements', 'Shower petals (if allowed)', '2 pens & 2 clipboards for contract signing', 'Printed invitations (2 pcs)'] },
  { name: 'Reception Essentials', for: 'coord', items: ['Party poppers', 'Sparklers', 'Money dance materials (envelopes, pins, string, sash)', 'Souvenirs for guests', 'Souvenirs for sponsors / VIP', 'Souvenirs for entourage', 'Alcohol for registration', 'Printed photos for display', 'Laptop for AVP', 'Hard drive for photo/video raw files', 'Guest book', 'Game prizes', 'Flash drive (AVP, songs, monogram)', 'Containers for leftover food'] },
  { name: 'Questions for the Church / Officiant', for: 'coord', items: ['Copy of the ceremony flow and songs needed', 'Special requests from the officiant', 'Is closing the door for the bride allowed?', 'How much time does the florist get to set up?', 'Candle holder size', 'Music medium (USB, phone, CD) and if a band is allowed', 'Type of offertory needed', 'Are shower petals allowed for the recessional?', 'Do we provide readers and missalette?', 'Schedule of confession / rehearsal', 'Copy of church and reception policies'] }
];
const LEAD_FOR_TEMPLATE = { 'Emergency Kit': 'moh', 'Bring to the Venue': 'coord', 'Bride\'s Bag': 'moh', 'Groom\'s Bag': 'bm', 'Supplier Survival Kit': 'coord' };

function seedDayOf() {
  if (!S.roles || !S.roles.length) S.roles = DEFAULT_ROLES.slice();
  if (!S.duties || !S.duties.length) S.duties = DEFAULT_DUTIES.slice();
  const d = S.details;
  if (!d.locations.length) d.locations = LOCATION_TYPES.map(t => ({ id: uid('l'), type: t, name: t.startsWith('Reception') || t.startsWith('Ceremony') ? (S.setup.venue || '') : '', address: '', contact: '', phone: '', time: t.startsWith('Ceremony') ? (S.setup.ceremonyTime || '') : '' }));
  if (!d.prefs.length) d.prefs = PREFS_TEMPLATE.map(q => ({ id: uid('pf'), q, a: '' }));
  if (!d.rooms.length) d.rooms = ['Bride', 'Groom', 'Female entourage', 'Male entourage', 'Family'].map(w => ({ id: uid('r'), who: w, room: '' }));
  if (!S.photos.length) S.photos = PHOTO_TEMPLATE.map(t => ({ id: uid('ph'), text: t, done: false }));
  if (!S.flowers.length) S.flowers = FLOWER_TEMPLATE.map(t => ({ id: uid('fl'), detail: t, male: '', female: '', type: '' }));
}

// Gift recipients + ceremony program suggested formats
const GIFT_RECIPIENTS = ['Principal sponsors', 'Secondary sponsors', 'Guests (souvenirs)', 'Entourage', 'Suppliers / crew', 'Family', 'Each other'];
const GIFT_STATUS = [['budget', 'Budgeting'], ['expense', 'Expense'], ['cancelled', 'Cancelled']];
const CEREMONY_FORMATS = {
  'Catholic (Nuptial Mass)': ['Processional (entourage, then the bride)', 'Opening prayer / Introductory rites', 'Liturgy of the Word (readings & Gospel)', 'Homily', 'Rite of Marriage - declaration of consent', 'Exchange of vows', 'Blessing & exchange of rings', 'Arrhae (coins)', 'Cord & veil ceremony', 'Candle ceremony', 'Liturgy of the Eucharist', 'Nuptial blessing', 'Sign of peace', 'Holy Communion', 'Signing of the marriage contract', 'Presentation of the newlyweds', 'Recessional'],
  'Christian / Evangelical': ['Prelude & processional', 'Welcome & opening prayer', 'Worship song', 'Scripture reading', 'Message / exhortation', 'Declaration of intent', 'Exchange of vows', 'Exchange of rings', 'Unity ceremony (candle / sand)', 'Prayer for the couple', 'Pronouncement as husband and wife', 'First kiss', 'Presentation of the couple', 'Recessional'],
  'Iglesia ni Cristo (INC)': ['Entrance / processional', 'Opening hymn', 'Opening prayer', 'Message from the minister', 'Exchange of vows', 'Exchange of rings', 'Pronouncement & counsel', 'Closing hymn', 'Closing prayer', 'Recessional'],
  'Civil / Judge': ['Processional', 'Welcome & remarks by the officiant', 'Words on marriage', 'Declaration of intent', 'Exchange of vows', 'Exchange of rings', 'Signing of the marriage certificate', 'Pronouncement', 'First kiss', 'Presentation of the couple', 'Recessional'],
  'Elopement / Intimate': ['Welcome & a few words', 'Personal vows', 'Exchange of rings', 'Pronouncement', 'First kiss', 'Toast & photos'],
  'Interfaith / Other': ['Processional', 'Welcome', 'Readings or blessings from each tradition', 'Declaration of intent', 'Exchange of vows', 'Exchange of rings', 'Unity ritual', 'Blessing for the couple', 'Pronouncement', 'Recessional']
};
