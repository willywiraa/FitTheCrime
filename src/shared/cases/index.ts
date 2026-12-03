import type { Case, CourtContent } from '../court/types';
import { bagSnatch } from './bag-snatch';
import { breadThief } from './bread-thief';
import { bribeBadge } from './bribe-badge';
import { examLeak } from './exam-leak';
import { fakeDiploma } from './fake-diploma';
import { forestFire } from './forest-fire';
import { freeRice } from './free-rice';
import { fuelResale } from './fuel-resale';
import { goldenPromise } from './golden-promise';
import { hospitalMoney } from './hospital-money';
import { loanApp } from './loan-app';
import { mangoTree } from './mango-tree';
import { mayorsSon } from './mayors-son';
import { minimarket } from './minimarket';
import { parkingBoss } from './parking-boss';
import { phoneShop } from './phone-shop';
import { powerPole } from './power-pole';
import { prizeScam } from './prize-scam';
import { riverPoison } from './river-poison';
import { roadFund } from './road-fund';
import { sandMine } from './sand-mine';
import { schoolRoof } from './school-roof';
import { trainPickpocket } from './train-pickpocket';
import { tripScam } from './trip-scam';

/** Every case in the pool. Each day's docket draws three of them. */
export const CASES: readonly Case[] = [
  breadThief,
  hospitalMoney,
  phoneShop,
  goldenPromise,
  bribeBadge,
  riverPoison,
  schoolRoof,
  freeRice,
  prizeScam,
  mangoTree,
  forestFire,
  parkingBoss,
  examLeak,
  loanApp,
  bagSnatch,
  powerPole,
  fakeDiploma,
  sandMine,
  fuelResale,
  tripScam,
  trainPickpocket,
  roadFund,
  mayorsSon,
  minimarket,
];

export const CASE_IDS: readonly string[] = CASES.map((c) => c.id);

/** The court for one docket: all cases, in the docket's order. */
export function courtFor(docket: readonly string[]): CourtContent {
  return { cases: [...CASES], day: [...docket] };
}
