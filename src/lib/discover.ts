/**
 * Mixes posts with the other discover content: after every two posts comes one
 * extra, taken in turn from each extra list, so no kind is bunched together.
 */
export function mixDiscover<T>(posts: readonly T[], extras: readonly (readonly T[])[]): T[] {
  const queue: T[] = [];
  const longest = Math.max(0, ...extras.map((list) => list.length));
  for (let i = 0; i < longest; i++) for (const list of extras) if (i < list.length) queue.push(list[i] as T);
  const out: T[] = [];
  let next = 0;
  posts.forEach((post, i) => {
    out.push(post);
    if (i % 2 === 1 && next < queue.length) out.push(queue[next++] as T);
  });
  return [...out, ...queue.slice(next)];
}
