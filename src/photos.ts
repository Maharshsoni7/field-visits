import { randomUUID } from 'expo-crypto';
import { isDevice } from 'expo-device';
import { File, Paths } from 'expo-file-system';
import { launchCameraAsync, launchImageLibraryAsync, requestCameraPermissionsAsync } from 'expo-image-picker';
import { Platform } from 'react-native';

// A visit stores only the file name. iOS can change the app's folder path after an update,
// so a full path saved today could be broken tomorrow.

/** Returns a temporary file, or undefined if the agent cancels. */
export async function takePhoto(): Promise<string | undefined> {
  // The iOS simulator has no camera, and opening it there crashes the whole app.
  if (Platform.OS === 'ios' && !isDevice) throw new Error('No camera on the simulator');
  const { granted } = await requestCameraPermissionsAsync();
  if (!granted) throw new Error('No camera permission');
  const result = await launchCameraAsync({ quality: 0.5 });
  return result.assets?.[0]?.uri;
}

export async function choosePhoto(): Promise<string | undefined> {
  const result = await launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.5 });
  return result.assets?.[0]?.uri;
}

function isTemporary(photo: string): boolean {
  return photo.startsWith('file:');
}

/** Copies a new photo out of the temporary folder, which the phone may empty at any time. */
export async function keepPhoto(photo: string): Promise<string> {
  if (!isTemporary(photo)) return photo; // none, or already kept
  const source = new File(photo);
  const name = `${randomUUID()}${source.extension}`;
  await source.copy(new File(Paths.document, name));
  return name;
}

export function photoUri(photo: string): string {
  return isTemporary(photo) ? photo : new File(Paths.document, photo).uri;
}
