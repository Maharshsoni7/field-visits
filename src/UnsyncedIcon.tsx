import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { colors } from './theme';

export function UnsyncedIcon() {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Not synced">
      <Ionicons name="cloud-offline-outline" size={24} color={colors.black} />
    </View>
  );
}
