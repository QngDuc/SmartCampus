import { Button, Screen } from "@/components/campus-ui";
import { s as baseStyles } from "@/constants/campus";
import { LocationPhotos } from "@/components/location-photos";
import { useAdaptiveStyles } from "@/components/theme-provider";
import { locations } from "@/data/mockData";
import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { approximateLocationIds } from "@/data/campusMap";

export default function LocationDetailScreen() {
  const s = useAdaptiveStyles(baseStyles);
  // id được truyền từ card địa điểm; params trên đường dẫn là chuỗi.
  const { id } = useLocalSearchParams<{ id: string }>();
  const location = locations.find((item) => String(item.id) === id);
  if (!location)
    return (
      <Screen back>
        <Text style={s.heading}>Không tìm thấy địa điểm.</Text>
      </Screen>
    );
  return (
    <Screen back>
      <View style={styles.photos}>
        <LocationPhotos key={location.id} locationId={location.id} />
      </View>
      <Text style={s.title}>{location.name}</Text>
      <Text style={s.badge}>{location.category}</Text>
      <View style={s.card}>
        <Text style={s.heading}>Giờ hoạt động</Text>
        <Text style={s.text}>{location.hours}</Text>
        <Text style={s.muted}>Giờ hoạt động tham khảo</Text>
      </View>
      <Text style={s.heading}>Về địa điểm</Text>
      <Text style={s.text}>{location.description}</Text>
      <Button
        title="Xem trên bản đồ"
        onPress={() =>
          router.push({
            pathname: "/(tabs)/map",
            params: { locationId: String(location.id) },
          })
        }
      />
      {approximateLocationIds.has(location.id) && (
        <Text style={s.muted}>
          Vị trí và tuyến đi được ước lượng từ sơ đồ trường, chưa khảo sát thực
          địa.
        </Text>
      )}
      <Button
        title="Dẫn đường trong trường"
        secondary
        onPress={() =>
          router.push({
            pathname: "/(tabs)/map",
            params: { locationId: String(location.id), directions: "1" },
          })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  photos: { height: 220, borderRadius: 16, overflow: "hidden" },
});
