export async function getItemAsync(key: string, _options?: unknown) {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}
export async function setItemAsync(key: string, value: string, _options?: unknown) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota / privacy mode errors on web
  }
}
export async function deleteItemAsync(key: string, _options?: unknown) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
  } catch {
    // Ignore storage errors on web
  }
}
