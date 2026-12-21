import * as SecureStore from '../utils/secureStore';

const TOKEN_KEY = 'mersal.authToken';

/** The JWT lives in the OS keychain/keystore, never in AsyncStorage. */
export async function loadToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function saveToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // nothing to clear
  }
}
