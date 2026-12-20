import raw from '../../content/curriculum/30days.ja.json';
import { buildCurriculum30, dayFrom } from './curriculum30.normalize';

export const curriculum30Ja = buildCurriculum30(raw, 'ja');

export function getDayCard(day: number) {
  return dayFrom(curriculum30Ja, day);
}
