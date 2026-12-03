// Fills the database with demo data. Demo accounts all end in @demo.livo.test
// and share DEMO_PASSWORD from server/.env; nothing else is touched.
//
//   npm run seed:demo -w server                 create (fails if demo data exists)
//   npm run seed:demo -w server -- --reset      delete demo data, create it again
//   npm run seed:demo -w server -- --add        add only the accounts still missing
//   npm run seed:demo -w server -- --no-images  without logos and portraits
//   npm run seed:demo -w server -- --images     only attach logos and portraits
//
// Dates are relative to now, so run it with --reset shortly before a demo.
import { randomBytes, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { BADGES, badgeCodeSchema, type Location, type TaskCategory } from '@volunteer-hours/shared'
import bcrypt from 'bcryptjs'
import type { Prisma } from '../generated/prisma/client.ts'
import { getDb } from '../lib/db.ts'
import { metrics } from '../modules/badges/service.ts'

const DOMAIN = '@demo.livo.test'
const TZ = 'Asia/Jerusalem'
const flags = new Set(process.argv.slice(2))
const email = (key: string) => key + DOMAIN
const isDemo = { email: { endsWith: DOMAIN } }

const place = (address: string, lat: number, lng: number): Location => ({ address, lat, lng, placeId: null })
const places = {
  manara: place('Al-Manara Square, Ramallah', 31.9038, 35.2042),
  bireh: place('Al-Quds Street, Al-Bireh', 31.9089, 35.2177),
  masyoun: place('Al-Masyoun, Ramallah', 31.8983, 35.1932),
  tireh: place('Al-Tireh, Ramallah', 31.9112, 35.1868),
  ersal: place('Ersal Street, Ramallah', 31.9065, 35.2001),
  birzeit: place('Old Town, Birzeit', 31.9716, 35.1953),
  beitunia: place('Main Street, Beitunia', 31.8963, 35.1667),
  beitHanina: place('Beit Hanina, Jerusalem', 31.8296, 35.2196),
  bethlehem: place('Manger Square, Bethlehem', 31.7043, 35.2075),
  nablus: place('Martyrs Square, Nablus', 32.2211, 35.2607),
  kadikoy: place('Kadıköy Square, Istanbul', 40.9905, 29.0233),
  moda: place('Moda Coast, Kadıköy, Istanbul', 40.9795, 29.0252),
  uskudar: place('Üsküdar Square, Istanbul', 41.0266, 29.0155),
  fatih: place('Fevzi Paşa Street, Fatih, Istanbul', 41.0191, 28.9473),
  sultanahmet: place('Sultanahmet Square, Istanbul', 41.0058, 28.9768),
  balat: place('Vodina Street, Balat, Istanbul', 41.0299, 28.9488),
  sisli: place('Halaskargazi Street, Şişli, Istanbul', 41.0546, 28.9877),
  macka: place('Maçka Park, Şişli, Istanbul', 41.0449, 28.9932),
  besiktas: place('Beşiktaş Square, Istanbul', 41.0430, 29.0061),
}
type PlaceKey = keyof typeof places

const inIstanbul = (key: PlaceKey) => places[key].address.endsWith('Istanbul')
const phone = (key: PlaceKey, group: string, i: number) =>
  `${inIstanbul(key) ? '+90 555 000' : '+970 59 000'} ${group}${String(i).padStart(2, '0')}`

const organizations = [
  { key: 'zad', name: 'Zad Humanitarian Organization', at: 'ersal', about: 'We collect, pack and deliver food so that no family in our neighbourhoods goes without a meal.' },
  { key: 'sanad', name: 'Sanad Humanitarian Organization', at: 'bireh', about: 'Sanad stands with elderly people and families who need a helping hand and some good company.' },
  { key: 'dif', name: "Dif' Humanitarian Shelter", at: 'beitunia', about: 'Warm shelter, blankets and clothes for people facing a hard winter.' },
  { key: 'athar', name: 'Athar Youth Volunteers', at: 'tireh', about: 'A youth team that leaves a good mark: planting, cleaning and refreshing shared places.' },
  { key: 'noor', name: 'Noor Educational Charity', at: 'masyoun', about: 'Free tutoring and learning circles for children and teenagers.' },
  { key: 'istijaba', name: 'Istijaba Emergency Response Team', at: 'manara', about: 'Trained volunteers supporting health days, mobile clinics and emergencies.' },
  { key: 'amal', name: 'Amal Child Welfare & Psychological Support', at: 'bethlehem', about: 'Safe, joyful activities and psychological support for children.' },
  { key: 'jusoor', name: 'Jusoor Community Initiative', at: 'nablus', about: 'A new initiative connecting neighbours with local community projects.', pending: true },
  { key: 'kopru', name: 'Köprü Community Volunteers', at: 'uskudar', about: 'We build bridges between neighbours in Istanbul: learning support, visits and winter help.' },
  { key: 'sofra', name: 'Sofra Food Sharing', at: 'fatih', about: 'Sharing a table with everyone: we sort donations, cook and serve warm meals.' },
  { key: 'yesil', name: 'Yeşil Adım Green Youth', at: 'besiktas', about: 'Young volunteers planting, cleaning and caring for the green corners of Istanbul.' },
] as const

const volunteers = [
  { key: 'layla', name: 'Layla Haddad', at: 'masyoun', photo: true, bio: 'Architecture student. I love giving my free afternoons to something useful.', skills: ['Teaching', 'Organizing', 'Arabic', 'English'] },
  { key: 'omar', name: 'Omar Nasser', at: 'bireh', photo: true, bio: 'Software developer, available on weekends.', skills: ['Driving', 'Logistics', 'IT'] },
  { key: 'sara', name: 'Sara Khalil', at: 'tireh', photo: true, bio: 'Nursing student.', skills: ['First aid', 'Elderly care'] },
  { key: 'yousef', name: 'Yousef Barakat', at: 'beitunia', photo: true, bio: 'Happy to carry, build and paint.', skills: ['Carpentry', 'Painting'] },
  { key: 'nour', name: 'Nour Awad', at: 'ersal', photo: true, bio: 'English literature graduate.', skills: ['Translation', 'Tutoring'] },
  { key: 'dana', name: 'Dana Saleh', at: 'birzeit', photo: true, bio: 'Art teacher who likes working with children.', skills: ['Art', 'Child activities'] },
  { key: 'karim', name: 'Karim Odeh', at: 'manara', bio: 'I have a car and a free evening or two.', skills: ['Driving'] },
  { key: 'hala', name: 'Hala Mansour', at: 'beitHanina', bio: 'Pharmacist.', skills: ['Health', 'First aid'] },
  { key: 'tariq', name: 'Tariq Jaber', at: 'bethlehem', bio: 'Photographer and hiker.', skills: ['Photography', 'Planting'] },
  { key: 'rania', name: 'Rania Shaheen', at: 'nablus', bio: 'Accountant by day, volunteer on Saturdays.', skills: ['Data entry', 'Organizing'] },
  { key: 'elif', name: 'Elif Yılmaz', at: 'kadikoy', bio: 'University student in Kadıköy.', skills: ['Tutoring', 'Turkish', 'English'] },
  { key: 'mert', name: 'Mert Demir', at: 'besiktas', bio: 'Weekend volunteer who loves the outdoors.', skills: ['Logistics', 'Planting'] },
  { key: 'zeynep', name: 'Zeynep Kaya', at: 'uskudar', bio: 'Psychology graduate.', skills: ['Elderly care', 'Child activities'] },
  { key: 'emre', name: 'Emre Şahin', at: 'fatih', bio: 'Engineer with free evenings.', skills: ['Driving', 'Organizing'] },
] as const

type VolunteerKey = (typeof volunteers)[number]['key']
type Outcome = 'attended' | 'absent' | 'accepted' | 'pending' | 'rejected'
type Question = { text: string; type: 'SHORT_TEXT' | 'YES_NO' | 'CHOICE'; options?: string[]; answers: string[] }
type DemoTask = {
  org: (typeof organizations)[number]['key']; title: string; category: TaskCategory; at: PlaceKey
  day: number; hour: number; hours: number; seats: number; about: string; info: string
  questions?: Question[]; people: Partial<Record<VolunteerKey, Outcome>>; live?: boolean
}

const car: Question = { text: 'Do you have a car?', type: 'YES_NO', answers: ['yes', 'no', 'no', 'yes'] }
const shirt: Question = { text: 'Which T-shirt size do you wear?', type: 'CHOICE', options: ['S', 'M', 'L', 'XL'], answers: ['M', 'L', 'S', 'XL'] }
const experience: Question = { text: 'Tell us about your experience with students.', type: 'SHORT_TEXT', answers: ['I tutored my cousins for two years.', 'I volunteer at a summer camp.', 'This would be my first time, and I am excited.'] }

const gloves = 'Gloves and water are provided. Parking is available nearby. You are welcome to bring a friend, but each person must apply.'
const closed = 'Wear comfortable clothes. The meeting point is the main entrance.'

const past = (org: DemoTask['org'], title: string, category: TaskCategory, at: PlaceKey, day: number, hour: number, hours: number, people: DemoTask['people']): DemoTask =>
  ({ org, title, category, at, day, hour, hours, seats: 10, people, about: title + '. A short, well organized shift with our team.', info: closed })

const tasks: DemoTask[] = [
  past('zad', 'Pack 200 food parcels', 'FOOD', 'ersal', -40, 10, 3, { layla: 'attended', omar: 'attended', karim: 'attended', rania: 'absent' }),
  past('sanad', 'Afternoon visit to elderly neighbours', 'ELDERLY', 'bireh', -35, 15, 2, { layla: 'attended', sara: 'attended', nour: 'attended' }),
  past('athar', 'Plant olive saplings in the park', 'ENVIRONMENT', 'tireh', -31, 9, 3, { layla: 'attended', tariq: 'attended', yousef: 'attended', omar: 'absent' }),
  past('noor', 'Homework club for school students', 'EDUCATION', 'masyoun', -27, 14, 2, { layla: 'attended', nour: 'attended', dana: 'attended' }),
  past('zad', 'Hand out hot meals downtown', 'FOOD', 'manara', -22, 16, 2, { layla: 'attended', omar: 'attended', sara: 'attended', hala: 'attended', karim: 'absent' }),
  past('amal', 'Back-to-school bag day', 'EDUCATION', 'bethlehem', -18, 11, 2, { layla: 'attended', dana: 'attended', tariq: 'attended' }),
  past('dif', 'Sort winter blankets and clothes', 'OTHER', 'beitunia', -14, 10, 3, { layla: 'attended', yousef: 'attended', rania: 'attended' }),
  past('zad', 'Deliver food boxes to families', 'FOOD', 'bireh', -10, 9, 2, { layla: 'attended', omar: 'attended', karim: 'attended', nour: 'absent', sara: 'rejected' }),
  past('athar', 'Repaint a village classroom', 'OTHER', 'birzeit', -6, 9, 4, { layla: 'attended', yousef: 'attended', dana: 'attended' }),
  past('istijaba', 'Health day registration desk', 'HEALTH', 'manara', -3, 9, 3, { sara: 'attended', hala: 'attended', omar: 'attended' }),
  past('zad', 'Weekend warehouse shift', 'FOOD', 'ersal', -2, 13, 3, { omar: 'attended', karim: 'attended', yousef: 'attended', rania: 'attended', tariq: 'absent' }),

  { org: 'istijaba', title: 'Community health fair: welcome desk', category: 'HEALTH', at: 'manara', day: 0, hour: 0, hours: 2, seats: 8, live: true,
    about: 'Welcome visitors, hand out leaflets and guide people to the check-up tables.', info: gloves,
    people: { layla: 'accepted', omar: 'accepted', sara: 'accepted', hala: 'pending' } },
  { org: 'zad', title: 'Pack Friday food parcels', category: 'FOOD', at: 'ersal', day: 1, hour: 10, hours: 2, seats: 10, questions: [car, shirt],
    about: 'Help us pack dry food parcels for 120 families before the weekend delivery.', info: gloves,
    people: { layla: 'accepted', omar: 'accepted', karim: 'accepted', rania: 'pending', yousef: 'pending', tariq: 'rejected' } },
  { org: 'sanad', title: 'Tea and company with elderly neighbours', category: 'ELDERLY', at: 'bireh', day: 2, hour: 16, hours: 2, seats: 3,
    about: 'Share a cup of tea, a good chat and a small gift box with elderly people who live alone.', info: 'A coordinator joins every visit. Please arrive ten minutes early.',
    people: { nour: 'accepted', sara: 'accepted', rania: 'accepted' } },
  { org: 'noor', title: 'English conversation hour for teenagers', category: 'EDUCATION', at: 'masyoun', day: 3, hour: 15, hours: 1.5, seats: 4, questions: [experience],
    about: 'Lead a relaxed English conversation circle for students aged 13 to 16.', info: 'Materials are prepared by our teachers. No teaching certificate needed.',
    people: { nour: 'accepted', dana: 'pending', layla: 'pending' } },
  { org: 'athar', title: 'Olive tree planting morning', category: 'ENVIRONMENT', at: 'tireh', day: 4, hour: 8, hours: 3, seats: 15, questions: [shirt],
    about: 'Plant young olive trees and water them with our youth team.', info: gloves,
    people: { tariq: 'accepted', yousef: 'accepted', layla: 'pending', karim: 'pending' } },
  { org: 'amal', title: 'School supplies for children', category: 'EDUCATION', at: 'bethlehem', day: 5, hour: 11, hours: 2, seats: 6,
    about: 'Prepare and hand out school bags, then join a short game with the children.', info: closed,
    people: { dana: 'accepted', tariq: 'pending' } },
  { org: 'dif', title: 'Evening winter blanket run', category: 'OTHER', at: 'beitunia', day: 6, hour: 18, hours: 2, seats: 8, questions: [car],
    about: 'Join our van and hand out blankets and warm drinks.', info: 'Dress warmly. Drivers are very welcome.',
    people: { karim: 'accepted', yousef: 'accepted', omar: 'pending' } },
  { org: 'zad', title: 'Hot meals on Main Street', category: 'FOOD', at: 'beitunia', day: 8, hour: 16, hours: 2, seats: 12,
    about: 'Serve warm meals from our street table and help tidy up afterwards.', info: gloves,
    people: { hala: 'accepted', rania: 'pending', sara: 'pending' } },
  { org: 'istijaba', title: 'Mobile clinic support', category: 'HEALTH', at: 'birzeit', day: 9, hour: 9, hours: 4, seats: 5, questions: [car],
    about: 'Help families register and wait comfortably while our medical team works.', info: 'Health background is helpful but not required.',
    people: { hala: 'accepted', sara: 'accepted', dana: 'pending' } },
  { org: 'sanad', title: 'Grocery boxes to elderly homes', category: 'ELDERLY', at: 'beitHanina', day: 11, hour: 10, hours: 2, seats: 6,
    about: 'Carry grocery boxes to the doorstep and check that everyone is doing well.', info: gloves,
    people: { omar: 'accepted', nour: 'pending' } },
  { org: 'athar', title: 'Paint and refresh a community classroom', category: 'OTHER', at: 'nablus', day: 12, hour: 9, hours: 4, seats: 10,
    about: 'Give a tired classroom a bright new coat of paint.', info: 'Wear clothes that may get paint on them. Lunch is provided.',
    people: { yousef: 'accepted', rania: 'accepted' } },
  { org: 'noor', title: 'Digital skills: first steps on a laptop', category: 'EDUCATION', at: 'masyoun', day: 14, hour: 17, hours: 2, seats: 5, questions: [experience],
    about: 'Sit with a student and practice email, documents and safe browsing.', info: 'Laptops are available in the room.',
    people: { omar: 'pending' } },
  { org: 'zad', title: 'Warehouse sorting shift', category: 'FOOD', at: 'ersal', day: 16, hour: 12, hours: 3, seats: 10,
    about: 'Sort donations, check dates and stack the shelves for next week.', info: gloves,
    people: { karim: 'pending' } },
  { org: 'amal', title: 'Reading and games afternoon', category: 'EDUCATION', at: 'bethlehem', day: 18, hour: 15, hours: 2, seats: 6,
    about: 'Read stories and play games in a safe space for children.', info: closed, people: {} },
  { org: 'athar', title: 'Neighbourhood clean-up walk', category: 'ENVIRONMENT', at: 'tireh', day: 20, hour: 9, hours: 2, seats: 20,
    about: 'Walk the neighbourhood with us and leave it cleaner than we found it.', info: gloves, people: {} },

  // Istanbul
  past('sofra', 'Pack food parcels for families', 'FOOD', 'fatih', -12, 10, 3, { elif: 'attended', mert: 'attended', zeynep: 'absent' }),
  past('yesil', 'Plant trees in Maçka Park', 'ENVIRONMENT', 'macka', -8, 10, 3, { elif: 'attended', mert: 'attended', emre: 'attended' }),
  past('kopru', 'Tea visit with elderly neighbours', 'ELDERLY', 'uskudar', -4, 15, 2, { elif: 'attended', zeynep: 'attended' }),
  { org: 'sofra', title: 'Hot meals in Kadıköy square', category: 'FOOD', at: 'kadikoy', day: 1, hour: 17, hours: 2, seats: 12,
    about: 'Serve warm meals from our shared table and help tidy up afterwards.', info: gloves,
    people: { mert: 'accepted', elif: 'accepted', emre: 'pending' } },
  { org: 'kopru', title: 'Homework help for newcomer children', category: 'EDUCATION', at: 'uskudar', day: 2, hour: 14, hours: 2, seats: 6, questions: [experience],
    about: 'Help children with homework in a small, friendly group.', info: 'Materials are prepared. Turkish, Arabic or English are all useful.',
    people: { zeynep: 'accepted', elif: 'pending' } },
  { org: 'yesil', title: 'Moda coast clean-up and planting', category: 'ENVIRONMENT', at: 'moda', day: 3, hour: 10, hours: 2, seats: 20,
    about: 'Clean the shoreline with us and plant new greenery along the path.', info: gloves,
    people: { emre: 'accepted', mert: 'pending' } },
  { org: 'sofra', title: 'Sort donations at the Fatih warehouse', category: 'FOOD', at: 'fatih', day: 5, hour: 12, hours: 3, seats: 10,
    about: 'Sort donated food, check dates and prepare boxes for the week.', info: closed,
    people: { emre: 'pending' } },
  { org: 'kopru', title: 'Winter blanket night in Sultanahmet', category: 'OTHER', at: 'sultanahmet', day: 7, hour: 19, hours: 2, seats: 8, questions: [car],
    about: 'Hand out blankets and warm drinks with our evening team.', info: 'Dress warmly. Drivers are very welcome.',
    people: { mert: 'accepted' } },
  { org: 'yesil', title: 'Paint a school classroom in Balat', category: 'OTHER', at: 'balat', day: 10, hour: 10, hours: 4, seats: 8,
    about: 'Give a neighbourhood classroom a fresh coat of paint.', info: 'Wear clothes that may get paint on them. Lunch is provided.',
    people: { zeynep: 'pending' } },
  { org: 'kopru', title: 'Grocery delivery to elderly homes', category: 'ELDERLY', at: 'sisli', day: 13, hour: 11, hours: 2, seats: 5,
    about: 'Deliver grocery bags to elderly neighbours and stay for a short chat.', info: gloves, people: {} },
  { org: 'yesil', title: 'Fruit tree planting day', category: 'ENVIRONMENT', at: 'besiktas', day: 17, hour: 9, hours: 3, seats: 15,
    about: 'Plant young fruit trees in a shared neighbourhood garden.', info: gloves, people: {} },
]

function zoneOffset(date: Date, zone: string): number {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23',
    year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    .formatToParts(date).map((p) => [p.type, Number(p.value)]))
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - Math.floor(date.getTime() / 1000) * 1000
}
const localDay = (date: Date, zone: string) => new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(date)
function localTime(dayOffset: number, hour: number, zone = TZ): Date {
  const [year, month, day] = localDay(new Date(), zone).split('-').map(Number)
  const guess = Date.UTC(year, month - 1, day + dayOffset, 0, hour * 60)
  return new Date(guess - zoneOffset(new Date(guess), zone))
}
function schedule(task: DemoTask) {
  if (!task.live) {
    const startsAt = localTime(task.day, task.hour, inIstanbul(task.at) ? 'Europe/Istanbul' : TZ)
    return { startsAt, endsAt: new Date(startsAt.getTime() + task.hours * 3_600_000) }
  }
  // Starts in about 25 minutes: still on the map, and scanning is already open.
  const step = 5 * 60_000
  const startsAt = new Date(Math.ceil((Date.now() + 25 * 60_000) / step) * step)
  const endOfDay = localTime(0, 23.9)
  const endsAt = new Date(Math.min(startsAt.getTime() + task.hours * 3_600_000, endOfDay.getTime()))
  if (endsAt <= startsAt) throw new Error('Too close to midnight for the live demo task')
  return { startsAt, endsAt }
}

const asset = async (path: string) =>
  'data:image/jpeg;base64,' + (await readFile(new URL('../../seed-assets/' + path, import.meta.url))).toString('base64')

const db = getDb()

async function attachImages() {
  for (const org of organizations) {
    if ('pending' in org) continue
    await db.organization.updateMany({ where: { user: { email: email(org.key) } }, data: { logoKey: await asset(`logos/${org.key}.jpg`) } })
  }
  for (const person of volunteers) {
    if (!('photo' in person)) continue
    await db.volunteer.updateMany({ where: { user: { email: email(person.key) } }, data: { photoKey: await asset(`people/${person.key}.jpg`) } })
  }
  console.log('Logos and portraits attached')
}

async function removeDemoData() {
  await db.application.deleteMany({ where: { OR: [{ task: { organization: { user: isDemo } } }, { volunteer: { user: isDemo } }] } })
  await db.notification.deleteMany({ where: { user: { role: 'ADMIN' }, type: 'ORGANIZATION_PENDING', message: { startsWith: 'Jusoor ' } } })
  await db.user.deleteMany({ where: isDemo })
}

async function create(password: string) {
  const passwordHash = await bcrypt.hash(password, 12)
  const users: { id: string; email: string; passwordHash: string; role: 'ORGANIZATION' | 'VOLUNTEER' }[] = []
  const user = (key: string, role: 'ORGANIZATION' | 'VOLUNTEER') => {
    const id = randomUUID()
    users.push({ id, email: email(key), passwordHash, role })
    return id
  }
  const present = new Set((await db.user.findMany({ where: isDemo, select: { email: true } })).map((u) => u.email))
  const newOrgs = organizations.filter((o) => !present.has(email(o.key)))
  const newVolunteers = volunteers.filter((v) => !present.has(email(v.key)))
  const orgRows = newOrgs.map((o) => {
    const i = organizations.indexOf(o)
    return {
      id: randomUUID(), userId: user(o.key, 'ORGANIZATION'), name: o.name, description: o.about, ...places[o.at],
      phone: phone(o.at, '01', i), licenseNumber: `LV-2026-${1000 + i}`,
      status: 'pending' in o ? ('PENDING' as const) : ('APPROVED' as const),
    }
  })
  const volunteerRows = newVolunteers.map((v) => ({
    id: randomUUID(), userId: user(v.key, 'VOLUNTEER'), name: v.name, bio: v.bio, skills: [...v.skills], ...places[v.at],
    phone: phone(v.at, '02', volunteers.indexOf(v)),
  }))
  const orgByKey = new Map<string, (typeof orgRows)[number]>(newOrgs.map((o, i) => [o.key, orgRows[i]]))
  const volunteerByKey = new Map<string, (typeof volunteerRows)[number]>(newVolunteers.map((v, i) => [v.key, volunteerRows[i]]))
  // Tasks belong to the organizations being created now.
  const newTasks = tasks.filter((t) => orgByKey.has(t.org))

  const taskRows: Prisma.TaskCreateManyInput[] = []
  const questionRows: Prisma.TaskQuestionCreateManyInput[] = []
  const applicationRows: Prisma.ApplicationCreateManyInput[] = []
  const answerRows: Prisma.AnswerCreateManyInput[] = []
  const notificationRows: Prisma.NotificationCreateManyInput[] = []
  const history = new Map<string, Parameters<typeof metrics>[0]>()
  const busy = new Map<string, { startsAt: Date; endsAt: Date; title: string }[]>()
  for (const task of newTasks) {
    const org = orgByKey.get(task.org)!
    const { startsAt, endsAt } = schedule(task)
    const taskId = randomUUID()
    taskRows.push({ id: taskId, organizationId: org.id, title: task.title, category: task.category,
      description: task.about, extraInfo: task.info, ...places[task.at], startsAt, endsAt, seats: task.seats })
    const questions = (task.questions ?? []).map((q, position) => ({ id: randomUUID(), q, position }))
    questionRows.push(...questions.map(({ id, q, position }) => ({ id, taskId, position, text: q.text, type: q.type, options: q.options ?? [], required: true })))
    let applicant = 0
    for (const [key, outcome] of Object.entries(task.people) as [VolunteerKey, Outcome][]) {
      const volunteer = volunteerByKey.get(key)
      if (!volunteer) continue
      const accepted = outcome === 'accepted' || outcome === 'attended' || outcome === 'absent'
      if (accepted) {
        const taken = busy.get(key) ?? []
        const clash = taken.find((t) => t.startsAt < endsAt && t.endsAt > startsAt)
        if (clash) throw new Error(`${key} is double booked: ${clash.title} / ${task.title}`)
        busy.set(key, [...taken, { startsAt, endsAt, title: task.title }])
      }
      const status = accepted ? ('ACCEPTED' as const) : outcome === 'rejected' ? ('REJECTED' as const) : ('PENDING' as const)
      const attendedAt = outcome === 'attended' ? new Date(startsAt.getTime() - 5 * 60_000) : null
      const id = randomUUID()
      applicationRows.push({ id, taskId, volunteerId: volunteer.id, status, attendedAt,
        createdAt: new Date(Math.min(startsAt.getTime() - 4 * 86_400_000, Date.now() - (applicant + 1) * 3_600_000)),
        rejectionReason: status === 'REJECTED' ? 'We already have enough volunteers for this shift.' : null,
        qrToken: accepted ? randomBytes(32).toString('base64url') : null,
        shortCode: accepted ? randomBytes(3).toString('hex').toUpperCase() : null })
      answerRows.push(...questions.map(({ id: questionId, q }) => ({ applicationId: id, questionId, value: q.answers[applicant % q.answers.length] })))
      history.set(volunteer.id, [...(history.get(volunteer.id) ?? []), { status, attendedAt, task: { startsAt, endsAt, organizationId: org.id } }])
      if (status === 'PENDING') notificationRows.push({ userId: org.userId, type: 'APPLICATION_RECEIVED' as const, message: `New application for ${task.title}.`, link: '/tasks/' + taskId })
      if (outcome === 'accepted') notificationRows.push({ userId: volunteer.userId, type: 'APPLICATION_ACCEPTED' as const, message: `Your application for ${task.title} was accepted.`, link: '/tasks/' + taskId })
      applicant++
    }
  }

  // Badges follow the same rules as the app; marked as seen so no popup appears.
  const badgeRows: Prisma.VolunteerBadgeCreateManyInput[] = []
  for (const [volunteerId, rows] of history) {
    const counts = metrics(rows)
    for (const badge of badgeCodeSchema.options) {
      if (counts[BADGES[badge].metric] >= BADGES[badge].target) badgeRows.push({ volunteerId, badge, seenAt: new Date() })
    }
  }
  const admins = await db.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } })

  await db.$transaction(async (tx) => {
    await tx.user.createMany({ data: users })
    await tx.organization.createMany({ data: orgRows })
    await tx.volunteer.createMany({ data: volunteerRows })
    await tx.task.createMany({ data: taskRows })
    await tx.taskQuestion.createMany({ data: questionRows })
    await tx.application.createMany({ data: applicationRows })
    await tx.answer.createMany({ data: answerRows })
    await tx.volunteerBadge.createMany({ data: badgeRows })
    await tx.notification.createMany({ data: [...notificationRows,
      ...(orgByKey.has('jusoor') ? admins : []).map((a) => ({ userId: a.id, type: 'ORGANIZATION_PENDING' as const, message: 'Jusoor Community Initiative is awaiting review.', link: '/admin' }))] })
  }, { maxWait: 60_000, timeout: 180_000 })

  console.log(`Created ${orgRows.length} organizations, ${volunteerRows.length} volunteers, ${taskRows.length} tasks, ${applicationRows.length} applications`)
  const live = taskRows[newTasks.findIndex((t) => t.live)]
  if (live) console.log(`Live check-in task starts at ${new Date(live.startsAt).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' })}`)
}

try {
  if (flags.has('--images')) {
    await attachImages()
  } else {
    const password = process.env.DEMO_PASSWORD
    if (!password || password.length < 8) throw new Error('Set DEMO_PASSWORD (8+ characters) in server/.env')
    const existing = await db.user.count({ where: isDemo })
    if (existing && !flags.has('--reset') && !flags.has('--add')) throw new Error('Demo data already exists. Use --add or --reset.')
    if (existing && flags.has('--reset')) await removeDemoData()
    await create(password)
    if (!flags.has('--no-images')) await attachImages()
  }
} finally {
  await db.$disconnect()
}
