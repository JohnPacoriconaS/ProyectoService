/** The connected role catalog currently defines only the administrative role. */
export function hasAdminPanelRole(roleName: unknown): boolean {
  return typeof roleName === 'string' && roleName.trim().toLocaleLowerCase('en-US') === 'admin';
}
