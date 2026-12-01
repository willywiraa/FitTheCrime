import type { UiResponse } from '@devvit/web/shared';
import { Hono } from 'hono';
import { postTodaysDocket } from '../core/docket';

/**
 * Routes Reddit itself calls: the moderator menu and the daily schedule.
 * Installing the app posts nothing; a moderator starts with the menu item.
 */
export const internal = new Hono();

internal.post('/menu/post-today', async (c) => {
  try {
    const post = await postTodaysDocket();
    if (!post) return c.json<UiResponse>({ showToast: 'Posting it now, try again in a minute' });
    return c.json<UiResponse>(
      post.isNew ? { navigateTo: post.url } : { showToast: "Today's docket is already up", navigateTo: post.url },
    );
  } catch (error) {
    console.error('menu post failed', error);
    return c.json<UiResponse>({ showToast: 'Could not create the post' }, 400);
  }
});

/** Every day at 00:00 UTC (devvit.json scheduler.tasks.daily-docket). */
internal.post('/scheduler/daily-docket', async (c) => {
  try {
    const post = await postTodaysDocket();
    const message = !post ? 'Another call is posting today' : post.isNew ? `Posted ${post.url}` : 'Already posted today';
    return c.json({ status: 'success', message });
  } catch (error) {
    console.error('daily post failed', error);
    return c.json({ status: 'error', message: 'Could not create the daily post' }, 500);
  }
});
