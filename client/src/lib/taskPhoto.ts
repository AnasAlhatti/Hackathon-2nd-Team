import type { TaskCategory } from '@volunteer-hours/shared'
import box from '../assets/tasks/box.webp'
import checkIn from '../assets/tasks/check-in.webp'
import clinic from '../assets/tasks/clinic.webp'
import doorstep from '../assets/tasks/doorstep.webp'
import homeVisit from '../assets/tasks/home-visit.webp'
import oliveTrees from '../assets/tasks/olive-trees.webp'
import painting from '../assets/tasks/painting.webp'
import schoolBag from '../assets/tasks/school-bag.webp'
import streetFood from '../assets/tasks/street-food.webp'
import tutoring from '../assets/tasks/tutoring.webp'
import warehouse from '../assets/tasks/warehouse.webp'
import winterNight from '../assets/tasks/winter-night.webp'

// Tasks have no uploaded image: the cover is picked from the title, then the category.
const byTitle: [RegExp, string][] = [
  [/blanket|winter|shelter/i, winterNight],
  [/welcome|registration|check-?in/i, checkIn],
  [/olive|tree|plant/i, oliveTrees],
  [/paint/i, painting],
  [/school (bag|suppl)|bag day/i, schoolBag],
  [/clinic|health/i, clinic],
  [/meal/i, streetFood],
  [/deliver|grocer/i, doorstep],
  [/warehouse|pack|parcel|sort/i, warehouse],
  [/elder|visit|tea/i, homeVisit],
]

const byCategory: Record<TaskCategory, string> = {
  FOOD: warehouse,
  EDUCATION: tutoring,
  HEALTH: clinic,
  ENVIRONMENT: oliveTrees,
  ELDERLY: homeVisit,
  OTHER: box,
}

export function taskPhoto(task: { title: string; category: TaskCategory }): string {
  return byTitle.find(([pattern]) => pattern.test(task.title))?.[1] ?? byCategory[task.category]
}
