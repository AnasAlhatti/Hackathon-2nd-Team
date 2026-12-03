/**
 * Fictional demo data (DEMO ONLY). All organizations, people, phone numbers and
 * licences are invented. Dates are generated relative to "now" so the demo
 * always has upcoming tasks, one task in progress and a history.
 */
import type { ApplicationStatus, BadgeCode, Location, Question, TaskCategory } from '@volunteer-hours/shared'
import { DEMO_PLACES as P } from '../lib/places.ts'
import type { Db, DbApplication, DbBadge, DbNotification, DbOrganization, DbTask, DbUser, DbVolunteer } from './db.ts'

export const DEMO_PASSWORD = 'demo1234'

export const DEMO_ACCOUNTS = [
  { label: 'Volunteer', name: 'Laila Haddad', email: 'laila@livo.demo', note: '9 tasks attended, one away from a badge' },
  { label: 'Organization', name: 'Al-Khair Charity', email: 'alkhair@livo.demo', note: 'Approved, has applicants waiting' },
  { label: 'Pending organization', name: 'Hope Medical Aid', email: 'hope@livo.demo', note: 'Waiting for admin review' },
  { label: 'Admin', name: 'LIVO Admin', email: 'admin@livo.demo', note: 'Reviews organizations' },
] as const

const SHORT_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function makeShortCode(seed: number) {
  let n = Math.abs(seed * 2654435761) % 2 ** 31
  let out = ''
  for (let i = 0; i < 6; i++) {
    out += SHORT_CODE_CHARS[n % SHORT_CODE_CHARS.length]
    n = Math.floor(n / SHORT_CODE_CHARS.length) + (i + 7) * 131
  }
  return out
}

export function buildSeed(now: Date): Omit<Db, 'version'> {
  const iso = (d: Date) => d.toISOString()
  const at = (dayOffset: number, hour: number, minute = 0) => {
    const d = new Date(now)
    d.setDate(d.getDate() + dayOffset)
    d.setHours(hour, minute, 0, 0)
    return iso(d)
  }
  const ago = (minutes: number) => iso(new Date(now.getTime() - minutes * 60_000))
  const fromNow = (minutes: number) => iso(new Date(now.getTime() + minutes * 60_000))
  /** Day offset of `weekday` (0 = Sunday) `weeksAgo` weeks back. */
  const pastWeekday = (weeksAgo: number, weekday: number) => {
    const diff = (now.getDay() - weekday + 7) % 7 || 7
    return -(diff + (weeksAgo - 1) * 7)
  }
  const nextWeekday = (weekday: number) => (weekday - now.getDay() + 7) % 7 || 7

  // ---------------------------------------------------------------- users
  const users: DbUser[] = []
  const volunteers: DbVolunteer[] = []
  const organizations: DbOrganization[] = []

  users.push({ id: 'u_admin', email: 'admin@livo.demo', password: DEMO_PASSWORD, role: 'ADMIN', name: 'LIVO Admin' })

  const addVolunteer = (
    id: string,
    name: string,
    location: Location,
    extra: Partial<DbVolunteer> = {},
  ) => {
    const first = name.split(' ')[0].toLowerCase()
    users.push({ id, email: `${first}@livo.demo`, password: DEMO_PASSWORD, role: 'VOLUNTEER', name })
    volunteers.push({
      id,
      phone: `+970 59 ${String(1000000 + volunteers.length * 7919).slice(1, 4)} 0${volunteers.length}00`,
      bio: null,
      skills: [],
      photoUrl: null,
      location,
      ...extra,
    })
  }

  addVolunteer('v_laila', 'Laila Haddad', P.masyoun, {
    bio: 'Architecture student. I volunteer on weekends and love anything that brings neighbours together.',
    skills: ['First aid', 'Arabic & English', 'Cooking', 'Driving'],
  })
  addVolunteer('v_omar', 'Omar Nasser', P.bireh, { skills: ['Logistics', 'Driving'], bio: 'Weekend volunteer, owns a van.' })
  addVolunteer('v_sara', 'Sara Khalil', P.manara, { skills: ['Cooking', 'Event support'] })
  addVolunteer('v_yousef', 'Yousef Darwish', P.tireh, { skills: ['Heavy lifting', 'Driving'] })
  addVolunteer('v_maya', 'Maya Saleh', P.ersal, {
    skills: ['Food safety', 'Customer service'],
    bio: 'Nutrition graduate. Happy to help with anything food related.',
  })
  addVolunteer('v_ahmad', 'Ahmad Odeh', P.beitunia, { skills: ['Teaching', 'Arabic'] })
  addVolunteer('v_rania', 'Rania Barakat', P.masyoun, { skills: ['Elderly care', 'Nursing'] })
  addVolunteer('v_karim', 'Karim Hamdan', P.birzeit, { skills: ['Gardening'] })
  addVolunteer('v_lina', 'Lina Mansour', P.bireh, { skills: ['Packing', 'Inventory'] })
  addVolunteer('v_hana', 'Hana Qasem', P.beitHanina, { skills: ['Translation', 'English'] })
  addVolunteer('v_sami', 'Sami Jaber', P.manara, { skills: ['Photography'] })
  addVolunteer('v_dina', 'Dina Awad', P.tireh, { skills: ['Cooking'] })
  addVolunteer('v_tariq', 'Tariq Zayed', P.bethlehem, { skills: ['First aid'] })

  const addOrganization = (org: Omit<DbOrganization, 'logoUrl'>) => {
    users.push({ id: org.id, email: org.email, password: DEMO_PASSWORD, role: 'ORGANIZATION', name: org.name })
    organizations.push({ ...org, logoUrl: null })
  }

  addOrganization({
    id: 'o_alkhair',
    name: 'Al-Khair Charity',
    email: 'alkhair@livo.demo',
    phone: '+970 2 000 1101',
    location: P.ersal,
    description:
      'Al-Khair Charity has supported families in Ramallah and Al-Bireh since 2009 with hot meals, food parcels and winter aid. Volunteers cook, pack and deliver with us every week.',
    websiteUrl: 'https://alkhair.example',
    licenseNumber: 'NGO-RA-0417',
    hasLicenseFile: true,
    status: 'APPROVED',
    statusReason: null,
    createdAt: at(-120, 10),
  })
  addOrganization({
    id: 'o_green',
    name: 'Green Hands Society',
    email: 'green@livo.demo',
    phone: '+970 2 000 1102',
    location: P.tireh,
    description: 'We plant trees, clean parks and run recycling drives across the Ramallah district.',
    websiteUrl: 'https://greenhands.example',
    licenseNumber: 'NGO-RA-0522',
    hasLicenseFile: true,
    status: 'APPROVED',
    statusReason: null,
    createdAt: at(-100, 10),
  })
  addOrganization({
    id: 'o_noor',
    name: 'Noor Learning Center',
    email: 'noor@livo.demo',
    phone: '+970 2 000 1103',
    location: P.beitunia,
    description: 'Free after-school reading and homework clubs for children aged 6 to 12.',
    websiteUrl: null,
    licenseNumber: 'NGO-RA-0638',
    hasLicenseFile: true,
    status: 'APPROVED',
    statusReason: null,
    createdAt: at(-90, 10),
  })
  addOrganization({
    id: 'o_rahma',
    name: 'Dar Al-Rahma Elderly Care',
    email: 'rahma@livo.demo',
    phone: '+970 2 000 1104',
    location: P.masyoun,
    description: 'A day centre for seniors offering company, meals and help with errands.',
    websiteUrl: 'https://daralrahma.example',
    licenseNumber: 'NGO-RA-0711',
    hasLicenseFile: true,
    status: 'APPROVED',
    statusReason: null,
    createdAt: at(-80, 10),
  })
  addOrganization({
    id: 'o_shifa',
    name: 'Shifa Health Network',
    email: 'shifa@livo.demo',
    phone: '+970 2 000 1105',
    location: P.bethlehem,
    description: 'Community health days, blood drives and first-aid training in Bethlehem and Jerusalem.',
    websiteUrl: 'https://shifa.example',
    licenseNumber: 'NGO-BT-0215',
    hasLicenseFile: true,
    status: 'APPROVED',
    statusReason: null,
    createdAt: at(-70, 10),
  })
  addOrganization({
    id: 'o_hope',
    name: 'Hope Medical Aid',
    email: 'hope@livo.demo',
    phone: '+970 2 000 1106',
    location: P.beitHanina,
    description: 'Mobile clinics and medicine deliveries for families who cannot reach a pharmacy.',
    websiteUrl: 'https://hopemedical.example',
    licenseNumber: 'NGO-JR-0903',
    hasLicenseFile: true,
    status: 'PENDING',
    statusReason: null,
    createdAt: ago(26 * 60),
  })
  addOrganization({
    id: 'o_atfal',
    name: 'Atfaluna Play Space',
    email: 'atfaluna@livo.demo',
    phone: '+970 2 000 1107',
    location: P.manara,
    description: 'Safe play sessions and art workshops for children in Ramallah.',
    websiteUrl: null,
    licenseNumber: 'NGO-RA-0954',
    hasLicenseFile: true,
    status: 'PENDING',
    statusReason: null,
    createdAt: ago(5 * 60),
  })
  addOrganization({
    id: 'o_steps',
    name: 'Bright Steps Youth Club',
    email: 'steps@livo.demo',
    phone: '+970 2 000 1108',
    location: P.birzeit,
    description: 'Sports and mentoring for teenagers.',
    websiteUrl: null,
    licenseNumber: 'NGO-RA-0000',
    hasLicenseFile: true,
    status: 'REJECTED',
    statusReason: 'The licence number does not match the uploaded document. Please upload a clear copy of your current licence.',
    createdAt: at(-6, 11),
  })
  addOrganization({
    id: 'o_quick',
    name: 'QuickHelp Network',
    email: 'quickhelp@livo.demo',
    phone: '+970 2 000 1109',
    location: P.oldCity,
    description: 'Neighbourhood errands and deliveries.',
    websiteUrl: null,
    licenseNumber: 'NGO-JR-0481',
    hasLicenseFile: true,
    status: 'SUSPENDED',
    statusReason: 'Several volunteers reported tasks that did not take place as described.',
    createdAt: at(-60, 11),
  })

  // ---------------------------------------------------------------- tasks
  const tasks: DbTask[] = []
  const addTask = (t: Omit<DbTask, 'status' | 'statusReason' | 'questions' | 'hasApplications' | 'createdAt' | 'extraInfo'> & Partial<DbTask>) => {
    tasks.push({
      status: 'PUBLISHED',
      statusReason: null,
      questions: [],
      hasApplications: false,
      extraInfo: null,
      createdAt: ago(60 * 24 * 3),
      ...t,
    })
  }

  const sat = nextWeekday(6)
  const carQuestion: Question = {
    id: 'q_car',
    text: 'Do you have a car to help deliver to homebound families?',
    type: 'YES_NO',
    options: [],
    required: true,
  }

  addTask({
    id: 't_meals',
    organizationId: 'o_alkhair',
    title: 'Saturday Meal Distribution',
    category: 'FOOD',
    location: P.bireh,
    startsAt: at(sat, 15),
    endsAt: at(sat, 17),
    seats: 5,
    description:
      'Help us serve and hand out 200 hot meals to families in Al-Bireh. You will plate meals, pack them into boxes and hand them to families at the door, with a team lead guiding you the whole time.',
    extraInfo:
      'Parking is available in the lot behind our building on Al-Quds Street. Please arrive 10 minutes early so we can start on time. Gloves, aprons and hairnets are provided. Wear closed shoes and comfortable clothes. Volunteers must be 16 or older. You can bring a friend if they apply separately. No previous experience is needed; a team lead explains everything at the start. Transportation is not provided. Water and a light snack are provided for volunteers.',
    questions: [carQuestion],
  })
  addTask({
    id: 't_clothes',
    organizationId: 'o_rahma',
    title: 'Winter Clothes Sorting',
    category: 'ELDERLY',
    location: P.masyoun,
    startsAt: at(sat, 14),
    endsAt: at(sat, 16),
    seats: 3,
    description: 'Sort donated coats, scarves and blankets by size so seniors can choose what they need next week.',
    extraInfo: 'The centre is on the ground floor with step-free access. Tea is served at the end.',
  })
  addTask({
    id: 't_packages',
    organizationId: 'o_alkhair',
    title: 'Food Package Preparation',
    category: 'FOOD',
    location: P.ersal,
    startsAt: at(1, 10),
    endsAt: at(1, 12),
    seats: 8,
    description: 'Pack rice, lentils, oil and tea into family parcels for this week’s deliveries.',
    extraInfo: 'Our warehouse is on Ersal Street, entrance from the side lane. Street parking only. Gloves are provided.',
  })
  addTask({
    id: 't_visit',
    organizationId: 'o_rahma',
    title: 'Afternoon Tea with Seniors',
    category: 'ELDERLY',
    location: P.masyoun,
    startsAt: at(1, 17),
    endsAt: at(1, 18, 30),
    seats: 6,
    description: 'Spend an afternoon chatting, playing backgammon and serving tea to the seniors at our day centre.',
    extraInfo: 'No experience needed. Please be patient and speak clearly. The centre has a small car park.',
  })
  addTask({
    id: 't_park',
    organizationId: 'o_green',
    title: 'Community Park Cleanup',
    category: 'ENVIRONMENT',
    location: P.tireh,
    startsAt: at(2, 9),
    endsAt: at(2, 11),
    seats: 12,
    description: 'Collect litter, sort recyclables and tidy the flower beds in Al-Tireh park before the weekend.',
    extraInfo: 'Gloves, bags and grabbers are provided. Bring a hat and a water bottle. Meet at the main gate.',
  })
  addTask({
    id: 't_blood',
    organizationId: 'o_shifa',
    title: 'Blood Drive Welcome Desk',
    category: 'HEALTH',
    location: P.bethlehem,
    startsAt: at(2, 9),
    endsAt: at(2, 13),
    seats: 6,
    description: 'Welcome donors, help them fill in the registration form and hand out juice after they donate.',
    extraInfo: 'You do not need medical training. Volunteers must be 18 or older. Parking is available at the municipal car park.',
  })
  addTask({
    id: 't_reading',
    organizationId: 'o_noor',
    title: 'After-School Reading Hour',
    category: 'EDUCATION',
    location: P.beitunia,
    startsAt: at(3, 16),
    endsAt: at(3, 17),
    seats: 4,
    description: 'Read stories aloud with small groups of children and help them pick books to take home.',
    extraInfo: 'Books are provided. Volunteers working with children must be 18 or older.',
    questions: [
      { id: 'q_age', text: 'Which age group would you prefer?', type: 'CHOICE', options: ['6–8 years', '9–12 years', 'No preference'], required: true },
      { id: 'q_lang', text: 'Which languages can you read aloud in?', type: 'SHORT_TEXT', options: [], required: false },
    ],
  })
  addTask({
    id: 't_forms',
    organizationId: 'o_alkhair',
    title: 'Forms & Translation Help Desk',
    category: 'OTHER',
    location: P.manara,
    startsAt: at(3, 11),
    endsAt: at(3, 12, 30),
    seats: 3,
    description: 'Help families read, translate and fill in aid application forms in Arabic and English.',
    extraInfo: 'Good written Arabic and English needed. Laptops are provided.',
  })
  addTask({
    id: 't_grocery',
    organizationId: 'o_rahma',
    title: 'Grocery Help for Seniors',
    category: 'ELDERLY',
    location: P.manara,
    startsAt: at(4, 10),
    endsAt: at(4, 11),
    seats: 4,
    description: 'Walk with a senior to the market, help carry their shopping and keep them company on the way.',
  })
  addTask({
    id: 't_olive',
    organizationId: 'o_green',
    title: 'Olive Tree Planting',
    category: 'ENVIRONMENT',
    location: P.birzeit,
    startsAt: at(5, 8),
    endsAt: at(5, 10, 30),
    seats: 15,
    description: 'Plant 60 young olive trees on the hills outside Birzeit with our team of growers.',
    extraInfo: 'Wear work clothes and sturdy shoes. Tools and gloves are provided. A shuttle leaves Al-Manara Square at 7:30.',
  })
  addTask({
    id: 't_bags',
    organizationId: 'o_noor',
    title: 'School Bag Handout',
    category: 'EDUCATION',
    location: P.beitHanina,
    startsAt: at(6, 13),
    endsAt: at(6, 14, 30),
    seats: 10,
    description: 'Hand out school bags filled with notebooks and stationery to children starting the new term.',
  })
  addTask({
    id: 't_warehouse',
    organizationId: 'o_alkhair',
    title: 'Charity Warehouse Organization',
    category: 'OTHER',
    location: P.ersal,
    startsAt: at(7, 10),
    endsAt: at(7, 12),
    seats: 6,
    description: 'Label shelves, count stock and organise donations so parcels can be packed faster.',
  })
  addTask({
    id: 't_firstaid',
    organizationId: 'o_shifa',
    title: 'First Aid Kit Packing',
    category: 'HEALTH',
    location: P.oldCity,
    startsAt: at(8, 18),
    endsAt: at(8, 19),
    seats: 8,
    description: 'Assemble first aid kits for schools: bandages, antiseptic, gloves and an instruction card.',
  })
  addTask({
    id: 't_awareness',
    organizationId: 'o_shifa',
    title: 'Health Awareness Stand',
    category: 'HEALTH',
    location: P.oldCity,
    startsAt: at(4, 12),
    endsAt: at(4, 14),
    seats: 4,
    status: 'SUSPENDED',
    statusReason: 'Missing details about the location and the people in charge.',
    description: 'Hand out leaflets about diabetes prevention.',
  })
  addTask({
    id: 't_bread',
    organizationId: 'o_alkhair',
    title: 'Bread Baking Morning',
    category: 'FOOD',
    location: P.ersal,
    startsAt: at(1, 7),
    endsAt: at(1, 9),
    seats: 4,
    status: 'CANCELLED',
    description: 'Bake fresh bread for the weekly parcels.',
  })
  addTask({
    id: 't_quick',
    organizationId: 'o_quick',
    title: 'Neighbourhood Delivery Run',
    category: 'OTHER',
    location: P.oldCity,
    startsAt: at(2, 16),
    endsAt: at(2, 18),
    seats: 5,
    description: 'Deliver parcels around the Old City.',
  })
  // In progress right now, so the QR scan works during the demo.
  addTask({
    id: 't_soup',
    organizationId: 'o_alkhair',
    title: 'Soup Kitchen Lunch Service',
    category: 'FOOD',
    location: P.manara,
    startsAt: ago(20),
    endsAt: fromNow(100),
    seats: 6,
    description: 'Serve lentil soup and bread to lunch guests at our community kitchen near Al-Manara.',
    extraInfo: 'Aprons are provided. Please tie long hair back.',
  })

  // Past tasks: history for volunteers and numbers for the analytics.
  type Past = { id: string; org: string; title: string; category: TaskCategory; place: Location; day: number; from: [number, number]; to: [number, number]; seats: number }
  const past: Past[] = [
    { id: 'p_ak1', org: 'o_alkhair', title: 'Saturday Meal Distribution', category: 'FOOD', place: P.bireh, day: pastWeekday(1, 6), from: [15, 0], to: [17, 0], seats: 6 },
    { id: 'p_ak2', org: 'o_alkhair', title: 'Saturday Meal Distribution', category: 'FOOD', place: P.bireh, day: pastWeekday(2, 6), from: [15, 0], to: [17, 0], seats: 6 },
    { id: 'p_ak3', org: 'o_alkhair', title: 'Food Package Preparation', category: 'FOOD', place: P.ersal, day: pastWeekday(2, 2), from: [10, 0], to: [12, 0], seats: 6 },
    { id: 'p_ak4', org: 'o_alkhair', title: 'Friday Lunch for Families', category: 'FOOD', place: P.manara, day: pastWeekday(3, 5), from: [13, 0], to: [15, 0], seats: 5 },
    { id: 'p_ak5', org: 'o_alkhair', title: 'Saturday Meal Distribution', category: 'FOOD', place: P.bireh, day: pastWeekday(4, 6), from: [15, 0], to: [17, 0], seats: 6 },
    { id: 'p_ak6', org: 'o_alkhair', title: 'Evening Bread Run', category: 'FOOD', place: P.ersal, day: pastWeekday(5, 3), from: [18, 0], to: [19, 30], seats: 4 },
    { id: 'p_ak7', org: 'o_alkhair', title: 'Winter Blanket Drive', category: 'OTHER', place: P.ersal, day: pastWeekday(7, 6), from: [10, 0], to: [13, 0], seats: 8 },
    { id: 'p_gr1', org: 'o_green', title: 'Riverside Litter Pick', category: 'ENVIRONMENT', place: P.tireh, day: pastWeekday(3, 6), from: [9, 0], to: [11, 0], seats: 10 },
    { id: 'p_gr2', org: 'o_green', title: 'Seedling Nursery Day', category: 'ENVIRONMENT', place: P.birzeit, day: pastWeekday(6, 5), from: [8, 0], to: [10, 30], seats: 10 },
    { id: 'p_no1', org: 'o_noor', title: 'Homework Club', category: 'EDUCATION', place: P.beitunia, day: pastWeekday(2, 1), from: [16, 0], to: [17, 0], seats: 4 },
    { id: 'p_no2', org: 'o_noor', title: 'Story Time Saturday', category: 'EDUCATION', place: P.beitunia, day: pastWeekday(5, 4), from: [16, 0], to: [17, 30], seats: 4 },
    { id: 'p_ra1', org: 'o_rahma', title: 'Sunday Lunch Companions', category: 'ELDERLY', place: P.masyoun, day: pastWeekday(4, 0), from: [17, 0], to: [18, 30], seats: 5 },
  ]
  for (const p of past) {
    addTask({
      id: p.id,
      organizationId: p.org,
      title: p.title,
      category: p.category,
      location: p.place,
      startsAt: at(p.day, p.from[0], p.from[1]),
      endsAt: at(p.day, p.to[0], p.to[1]),
      seats: p.seats,
      description: `${p.title} with ${organizations.find((o) => o.id === p.org)?.name}.`,
      createdAt: at(p.day - 7, 9),
    })
  }

  // ---------------------------------------------------------------- applications
  const applications: DbApplication[] = []
  let seq = 0
  const taskById = (id: string) => tasks.find((t) => t.id === id)!
  const apply = (
    taskId: string,
    volunteerId: string,
    status: ApplicationStatus,
    opts: { attended?: boolean; attendedAt?: string; answers?: { questionId: string; value: string }[]; reason?: string } = {},
  ) => {
    seq += 1
    const task = taskById(taskId)
    task.hasApplications = true
    const accepted = status === 'ACCEPTED'
    applications.push({
      id: `a_${String(seq).padStart(3, '0')}`,
      taskId,
      volunteerId,
      status,
      rejectionReason: opts.reason ?? null,
      attendedAt: opts.attendedAt ?? (opts.attended ? iso(new Date(Date.parse(task.startsAt) - 10 * 60_000)) : null),
      answers: opts.answers ?? [],
      qrToken: accepted ? `qr.${taskId}.${volunteerId}.${seq.toString(36)}x${(seq * 7919).toString(36)}` : null,
      shortCode: accepted ? makeShortCode(seq + 11) : null,
      createdAt: iso(new Date(Date.parse(task.startsAt) - (2 + (seq % 4)) * 86_400_000)),
    })
  }

  // Upcoming
  apply('t_meals', 'v_omar', 'ACCEPTED', { answers: [{ questionId: 'q_car', value: 'yes' }] })
  apply('t_meals', 'v_sara', 'ACCEPTED', { answers: [{ questionId: 'q_car', value: 'no' }] })
  apply('t_meals', 'v_yousef', 'ACCEPTED', { answers: [{ questionId: 'q_car', value: 'yes' }] })
  apply('t_meals', 'v_maya', 'PENDING', { answers: [{ questionId: 'q_car', value: 'yes' }] })
  apply('t_meals', 'v_ahmad', 'PENDING', { answers: [{ questionId: 'q_car', value: 'no' }] })
  apply('t_clothes', 'v_ahmad', 'ACCEPTED')
  apply('t_clothes', 'v_rania', 'ACCEPTED')
  apply('t_clothes', 'v_karim', 'ACCEPTED')
  apply('t_packages', 'v_lina', 'ACCEPTED')
  apply('t_packages', 'v_hana', 'ACCEPTED')
  apply('t_packages', 'v_sami', 'PENDING')
  apply('t_visit', 'v_rania', 'PENDING')
  apply('t_visit', 'v_tariq', 'ACCEPTED')
  apply('t_visit', 'v_dina', 'ACCEPTED')
  for (const v of ['v_karim', 'v_lina', 'v_sami', 'v_dina', 'v_yousef']) apply('t_park', v, 'ACCEPTED')
  apply('t_park', 'v_laila', 'ACCEPTED')
  apply('t_blood', 'v_tariq', 'ACCEPTED')
  apply('t_blood', 'v_hana', 'ACCEPTED')
  apply('t_reading', 'v_ahmad', 'ACCEPTED', { answers: [{ questionId: 'q_age', value: '6–8 years' }] })
  apply('t_reading', 'v_laila', 'PENDING', {
    answers: [
      { questionId: 'q_age', value: '9–12 years' },
      { questionId: 'q_lang', value: 'Arabic and English' },
    ],
  })
  apply('t_forms', 'v_hana', 'ACCEPTED')
  for (const v of ['v_karim', 'v_omar', 'v_sara', 'v_maya', 'v_dina', 'v_sami']) apply('t_olive', v, 'ACCEPTED')
  for (const v of ['v_ahmad', 'v_hana', 'v_lina']) apply('t_bags', v, 'ACCEPTED')
  apply('t_firstaid', 'v_tariq', 'ACCEPTED')
  apply('t_firstaid', 'v_laila', 'REJECTED', { reason: 'This session needs volunteers with a nursing background.' })
  apply('t_bread', 'v_laila', 'CANCELLED')
  apply('t_bread', 'v_sara', 'CANCELLED')
  apply('t_quick', 'v_omar', 'CANCELLED')

  // In progress: Omar is already checked in, Laila is waiting at the door.
  apply('t_soup', 'v_laila', 'ACCEPTED')
  apply('t_soup', 'v_omar', 'ACCEPTED', { attendedAt: ago(14) })
  apply('t_soup', 'v_sara', 'ACCEPTED')
  apply('t_soup', 'v_dina', 'ACCEPTED')

  // Past: Laila attended 9 tasks with 4 organizations and missed 1.
  const lailaAttended = ['p_ak7', 'p_gr2', 'p_no2', 'p_ra1', 'p_ak4', 'p_gr1', 'p_ak2', 'p_no1', 'p_ak1']
  for (const id of lailaAttended) apply(id, 'v_laila', 'ACCEPTED', { attended: true })
  apply('p_ak6', 'v_laila', 'ACCEPTED')

  // Other volunteers on past tasks (attended, absent, rejected, withdrawn).
  const pool = ['v_omar', 'v_sara', 'v_yousef', 'v_maya', 'v_ahmad', 'v_rania', 'v_karim', 'v_lina', 'v_hana', 'v_sami', 'v_dina', 'v_tariq']
  const plan: Record<string, [attended: number, absent: number, rejected: number, withdrawn: number]> = {
    p_ak1: [4, 1, 2, 1],
    p_ak2: [5, 0, 3, 0],
    p_ak3: [2, 1, 0, 1],
    p_ak4: [3, 0, 1, 0],
    p_ak5: [5, 1, 2, 1],
    p_ak6: [2, 1, 0, 0],
    p_ak7: [6, 1, 1, 0],
    p_gr1: [6, 1, 0, 1],
    p_gr2: [5, 2, 0, 0],
    p_no1: [2, 0, 1, 0],
    p_no2: [2, 1, 0, 0],
    p_ra1: [3, 0, 0, 1],
  }
  let cursor = 0
  for (const [taskId, [att, abs, rej, wd]] of Object.entries(plan)) {
    const next = () => pool[cursor++ % pool.length]
    for (let i = 0; i < att; i++) apply(taskId, next(), 'ACCEPTED', { attended: true })
    for (let i = 0; i < abs; i++) apply(taskId, next(), 'ACCEPTED')
    for (let i = 0; i < rej; i++) apply(taskId, next(), 'REJECTED', { reason: 'All seats were filled.' })
    for (let i = 0; i < wd; i++) apply(taskId, next(), 'WITHDRAWN')
  }

  // ---------------------------------------------------------------- badges
  const badges: DbBadge[] = []
  const award = (volunteerId: string, code: BadgeCode, taskId: string) => {
    const t = taskById(taskId)
    badges.push({ volunteerId, code, awardedAt: t.endsAt, seenAt: t.endsAt })
  }
  award('v_laila', 'FIRST_STEP', 'p_ak7')
  award('v_laila', 'FRIEND_OF_MANY', 'p_no2')
  award('v_laila', 'COMMITTED_VOLUNTEER', 'p_ak4')
  // Other volunteers: computed badges are fine to skip in the seed; awarding runs on new attendance.

  // ---------------------------------------------------------------- notifications
  const notifications: DbNotification[] = []
  let nseq = 0
  const notify = (userId: string, type: DbNotification['type'], message: string, link: string | null, minutesAgo: number, read = false) => {
    nseq += 1
    notifications.push({ id: `n_${nseq}`, userId, type, message, link, readAt: read ? ago(minutesAgo - 5) : null, createdAt: ago(minutesAgo) })
  }
  notify('v_laila', 'APPLICATION_ACCEPTED', 'Al-Khair Charity accepted you for “Soup Kitchen Lunch Service”.', '/volunteer/applications', 180)
  notify('v_laila', 'TASK_CANCELLED', 'Al-Khair Charity cancelled “Bread Baking Morning”. Your application was cancelled.', '/volunteer/applications', 60 * 20)
  notify('v_laila', 'APPLICATION_ACCEPTED', 'Green Hands Society accepted you for “Community Park Cleanup”.', '/volunteer/applications', 60 * 26, true)
  notify('v_laila', 'APPLICATION_REJECTED', 'Shifa Health Network did not accept your application for “First Aid Kit Packing”.', '/volunteer/applications', 60 * 50, true)
  notify('v_laila', 'BADGE_AWARDED', 'You earned the “Committed Volunteer” badge.', '/volunteer/impact', 60 * 24 * 20, true)
  notify('o_alkhair', 'APPLICATION_RECEIVED', 'Maya Saleh applied to “Saturday Meal Distribution”.', '/org/tasks/t_meals', 45)
  notify('o_alkhair', 'APPLICATION_RECEIVED', 'Ahmad Odeh applied to “Saturday Meal Distribution”.', '/org/tasks/t_meals', 95)
  notify('o_alkhair', 'APPLICATION_RECEIVED', 'Sami Jaber applied to “Food Package Preparation”.', '/org/tasks/t_packages', 60 * 5)
  notify('o_alkhair', 'ORGANIZATION_APPROVED', 'Your organization was approved. You can now publish tasks.', '/org', 60 * 24 * 110, true)
  notify('u_admin', 'ORGANIZATION_PENDING', 'Atfaluna Play Space registered and is waiting for review.', '/admin/organizations', 5 * 60)
  notify('u_admin', 'ORGANIZATION_PENDING', 'Hope Medical Aid registered and is waiting for review.', '/admin/organizations', 26 * 60)
  notify('o_steps', 'ORGANIZATION_REJECTED', 'Your organization was not approved. See the reason and resubmit.', '/org/status', 60 * 24 * 5)
  notify('o_quick', 'ORGANIZATION_SUSPENDED', 'Your organization was suspended. See the reason on your status page.', '/org/status', 60 * 24 * 2)

  return {
    seededAt: iso(now),
    users,
    volunteers,
    organizations,
    tasks,
    applications,
    badges,
    notifications,
    settings: { relaxScanWindow: false },
  }
}
