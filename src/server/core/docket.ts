import { context, reddit, redis } from '@devvit/web/server';
import { CASES, CASE_IDS } from '@shared/cases';
import { DOCKET_SIZE, dateKey, dateOfDay, dayNumber, docketFor, shortDate } from '@shared/daily';

/** Redis keys, in one place. */
export const keys = {
  start: () => 'court:start',
  postDay: (postId: string) => `post:${postId}:day`,
  dayPost: (day: number) => `day:${day}:post`,
  posting: (day: number) => `day:${day}:posting`,
  docket: (day: number) => `day:${day}:docket`,
  jury: (day: number, caseId: string) => `jury:${day}:${caseId}`,
  judges: (day: number) => `judges:${day}`,
  verdicts: (day: number, user: string) => `verdicts:${day}:${user}`,
  finished: (day: number, user: string) => `finished:${day}:${user}`,
  streak: (user: string) => `streak:${user}`,
};

/** "the bread thief, the hospital thief and the phone robber" */
function nicknames(docket: readonly string[]): string {
  const names = docket.map((id) => CASES.find((c) => c.id === id)?.nickname ?? id);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join('');
}

/** The UTC date of this subreddit's Docket #1: the day its court first opened. */
export async function courtStart(): Promise<string> {
  const known = await redis.get(keys.start());
  if (known) return known;
  await redis.set(keys.start(), dateKey(new Date()), { nx: true });
  return (await redis.get(keys.start())) ?? dateKey(new Date());
}

/** Today's docket number in this subreddit. */
export async function todayNumber(): Promise<number> {
  return dayNumber(new Date(), await courtStart());
}

/** The docket shown by a post: the day it was created for, or today for posts made before that was recorded. */
export async function dayOfPost(postId: string | undefined): Promise<number> {
  const stored = postId ? await redis.get(keys.postDay(postId)) : undefined;
  const day = Number(stored);
  return Number.isInteger(day) && day > 0 ? day : await todayNumber();
}

/** A stored docket, if it is still a full docket of cases that exist. */
function storedDocket(raw: string | undefined | null): string[] | null {
  try {
    const ids: unknown = JSON.parse(raw ?? '');
    const valid = Array.isArray(ids) && ids.length === DOCKET_SIZE && ids.every((id) => CASE_IDS.includes(id as string));
    return valid ? (ids as string[]) : null;
  } catch {
    return null;
  }
}

/**
 * The cases of docket `day`, fixed the first time anyone asks for them. New
 * cases reshuffle the pool, so without this a posted docket would change
 * under its title.
 */
export async function docketOf(day: number): Promise<string[]> {
  const key = keys.docket(day);
  const known = storedDocket(await redis.get(key));
  if (known) return known;
  await redis.set(key, JSON.stringify(docketFor(day, CASE_IDS)), { nx: true });
  return storedDocket(await redis.get(key)) ?? docketFor(day, CASE_IDS);
}

function postUrl(id: string): string {
  return `https://www.reddit.com/r/${context.subredditName}/comments/${id.replace(/^t3_/, '')}`;
}

/**
 * Today's post, unless a moderator removed it. If Reddit can't be asked, the
 * post counts as still up: a missed day is better than a duplicate post.
 */
async function postStillUp(day: number): Promise<string | null> {
  const id = await redis.get(keys.dayPost(day));
  if (!id) return null;
  try {
    const post = await reddit.getPostById(id as `t3_${string}`);
    return post.removed ? null : id;
  } catch {
    return id;
  }
}

export type Posted = { url: string; isNew: boolean };

/**
 * Posts today's docket in the current subreddit, at most once a day. If today's
 * post is up already, returns that one. Returns null while another call is in
 * the middle of posting (a double click on the menu, or the menu at midnight).
 */
export async function postTodaysDocket(): Promise<Posted | null> {
  const start = await courtStart();
  const day = dayNumber(new Date(), start);
  const existing = await postStillUp(day);
  if (existing) return { url: postUrl(existing), isNew: false };

  const claim = keys.posting(day);
  const token = `${Date.now()}:${Math.random()}`;
  await redis.set(claim, token, { nx: true, expiration: new Date(Date.now() + 60_000) });
  if ((await redis.get(claim)) !== token) return null;
  try {
    const docket = await docketOf(day);
    const post = await reddit.submitCustomPost({
      title: `Docket #${day} (${shortDate(dateOfDay(day, start))}): ${nicknames(docket)}. How would you sentence them?`,
      entry: 'default',
    });
    await redis.set(keys.postDay(post.id), String(day));
    await redis.set(keys.dayPost(day), post.id);
    return { url: postUrl(post.id), isNew: true };
  } finally {
    await redis.del(claim);
  }
}
