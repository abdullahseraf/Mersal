export async function getItemAsync(key: string, _options?: unknown) {
  return localStorage.getItem(key);
}
export async function setItemAsync(key: string, value: string, _options?: unknown) {
  localStorage.setItem(key, value);
}
export async function deleteItemAsync(key: string, _options?: unknown) {
  localStorage.removeItem(key);
}
