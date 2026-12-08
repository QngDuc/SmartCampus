import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { campusOverviewPhoto, locationImages } from '@/data/locationImages';

export function LocationPhotos({ locationId }: { locationId: number }) {
  const photos = locationImages[locationId] ?? [campusOverviewPhoto];
  const [width, setWidth] = useState(0);

  return (
    <ScrollView
      horizontal
      pagingEnabled
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={styles.gallery}
    >
      {photos.map(({ source, caption }, index) => (
        <View key={source} style={{ width }}>
          <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={caption} />
          <Text style={styles.caption}>
            {caption}{photos.length > 1 ? ` · ${index + 1}/${photos.length}` : ''}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  gallery: { flex: 1 },
  caption: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    color: '#FFFFFF',
  },
});
