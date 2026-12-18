import { Image, StyleSheet, View } from 'react-native';

import { Button } from './Button';
import { choosePhoto, photoUri, takePhoto } from './photos';

const CAMERA_ERROR = 'Camera not available. Check its permission, or use Library. The iOS simulator has no camera.';

type Props = { photo: string; onChange: (photo: string) => void; onError: (message: string) => void };

export function PhotoField({ photo, onChange, onError }: Props) {
  async function pick(getPhoto: () => Promise<string | undefined>, errorMessage: string) {
    onError('');
    try {
      const picked = await getPhoto();
      if (picked) onChange(picked);
    } catch {
      onError(errorMessage);
    }
  }

  if (photo !== '') {
    return (
      <View style={styles.field}>
        <Image accessibilityLabel="Shop front photo" source={{ uri: photoUri(photo) }} style={styles.photo} />
        <Button label="Remove photo" onPress={() => onChange('')} />
      </View>
    );
  }
  return (
    <View style={styles.choices}>
      <View style={styles.choice}>
        <Button label="Camera" onPress={() => pick(takePhoto, CAMERA_ERROR)} />
      </View>
      <View style={styles.choice}>
        <Button label="Library" onPress={() => pick(choosePhoto, 'Could not open the photo library.')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 12 },
  photo: { width: '100%', height: 180, borderRadius: 12 },
  choices: { flexDirection: 'row', gap: 12 },
  choice: { flex: 1 },
});
