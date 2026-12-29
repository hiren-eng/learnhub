/* Deleting comments safely.
 *
 * `Comment.parent` is a required NoAction self-relation, so a comment can never
 * be deleted while a reply still points at it. Two things follow, and both bit
 * us in practice:
 *
 *   1. The set has to be closed under descendants. A reply written by a real
 *      member (or by the admin account) under a placeholder comment is not
 *      matched by "everything the demo accounts wrote", but it still has to go —
 *      otherwise the parent can't be removed.
 *   2. The deletes have to run leaf-first. "All replies, then all parents" only
 *      works two levels deep; a reply to a reply is a parent too.
 *
 * Shared by purge-demo.mjs and seed.mjs so both get the same treatment.
 */

/**
 * Deletes every comment matching `rootWhere`, plus every reply beneath them, and
 * their likes. Returns the ids that were removed.
 */
export async function deleteCommentTrees(db, rootWhere) {
  const roots = await db.comment.findMany({ where: rootWhere, select: { id: true } });

  // ── Close the set over descendants ────────────────────────────────────────
  const ids = new Set(roots.map((c) => c.id));
  let frontier = [...ids];
  while (frontier.length) {
    const children = await db.comment.findMany({
      where: { parentId: { in: frontier } },
      select: { id: true },
    });
    frontier = children.map((c) => c.id).filter((id) => !ids.has(id));
    for (const id of frontier) ids.add(id);
  }
  if (ids.size === 0) return [];

  const all = [...ids];
  await db.commentLike.deleteMany({ where: { commentId: { in: all } } });

  // ── Delete leaf-first ─────────────────────────────────────────────────────
  let remaining = all;
  while (remaining.length) {
    const parents = new Set(
      (
        await db.comment.findMany({
          where: { parentId: { in: remaining } },
          select: { parentId: true },
        })
      ).map((c) => c.parentId)
    );
    const leaves = remaining.filter((id) => !parents.has(id));
    // Nothing is a leaf: a cycle, which the data model shouldn't allow. Stop
    // rather than spin forever — the caller reports what's left.
    if (leaves.length === 0) break;
    await db.comment.deleteMany({ where: { id: { in: leaves } } });
    remaining = remaining.filter((id) => parents.has(id));
  }

  return all;
}
