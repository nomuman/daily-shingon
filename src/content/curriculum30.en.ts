import raw from '../../content/curriculum/30days.en.json';
import { buildCurriculum30, dayFrom } from './curriculum30.normalize';

export const curriculum30En = buildCurriculum30(raw, 'en');

export function getDayCard(day: number) {
  return dayFrom(curriculum30En, day);
}
