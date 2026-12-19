import { StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';

export function PlaceholderScreen({ title }: { title: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },
});
