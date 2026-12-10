export function hasAdminPanelRole(roleName) {
    return typeof roleName === 'string' && roleName.trim().toLocaleLowerCase('en-US') === 'admin';
}
