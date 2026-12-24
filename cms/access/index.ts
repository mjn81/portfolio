import type { Access, FieldAccess, PayloadRequest } from 'payload'

/** owner > admin > editor > writer. Sign-up is closed: only admins create accounts (by invite). */
export type Role = 'owner' | 'admin' | 'editor' | 'writer'
type U = { id?: string | number; role?: Role } | null | undefined

const rank: Record<Role, number> = { writer: 1, editor: 2, admin: 3, owner: 4 }
export const atLeast = (user: U, role: Role) => !!user?.role && rank[user.role] >= rank[role]

export const isAdmin: Access = ({ req }) => atLeast(req.user as U, 'admin')
export const isEditor: Access = ({ req }) => atLeast(req.user as U, 'editor')
export const isStaff: Access = ({ req }) => !!req.user
export const editorField: FieldAccess = ({ req }) => atLeast(req.user as U, 'editor')
export const adminField: FieldAccess = ({ req }) => atLeast(req.user as U, 'admin')
export const adminOrSelf: Access = ({ req }) => {
  const u = req.user as U
  if (atLeast(u, 'admin')) return true
  return u?.id ? { id: { equals: u.id } } : false
}
/** Writers see and change only their own posts; editors and up see all. */
export const ownPostsOrEditor: Access = ({ req }) => {
  const u = req.user as U
  if (atLeast(u, 'editor')) return true
  return u?.id ? { author: { equals: u.id } } : false
}
/** Public reads only see published documents; staff see everything. */
export const publishedOrStaff: Access = ({ req }) => (req.user ? true : { _status: { equals: 'published' } })
export const userOf = (req: PayloadRequest) => req.user as U

/** For `admin.hidden`: hides a collection or global (menu and pages) below the given role. */
export const hiddenBelow =
  (role: Role) =>
  ({ user }: { user: unknown }) =>
    !atLeast(user as U, role)
