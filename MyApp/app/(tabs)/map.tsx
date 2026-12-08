import { useAdaptiveStyles, useAppTheme } from '@/components/theme-provider';
import { darkColors, darkText } from '@/constants/dark-ui';
import { lightColors } from '@/constants/light-ui';
import CampusMap from "@/components/campus-map";
import NavigationOverlay from "@/components/navigation-overlay";
import { s } from "@/constants/campus";
import {
  campusMap,
  isValidCoordinate,
  locationCoordinates,
  type Coordinate,
} from "@/data/campusMap";
import { canRoute, findCampusRoute, insideCampus } from "@/data/campusRouting";
import { gpxTracks } from "@/data/gpxTracks";
import { LocationPhotos } from "@/components/location-photos";
import { Image } from "expo-image";
import { locations } from "@/data/mockData";
import { useGpxNavigation } from "@/hooks/use-gpx-navigation";
import { showAlert } from "@/utils/feedback";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Location from "expo-location";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();
// Dữ liệu cố định không làm tạo lại lớp ghim khi gõ tìm kiếm.
const places = locations.flatMap((item) => {
  const coordinate = locationCoordinates[item.id];
  return isValidCoordinate(coordinate) && insideCampus(coordinate)
    ? [{ id: item.id, name: item.name, coordinate }]
    : [];
});

const noPlaces: typeof places = [];

export default function MapScreen() {
  const styles = useAdaptiveStyles(baseStyles);
  const pickerStyles = useAdaptiveStyles(s);
  const { isDark, fontsReady, colors: theme } = useAppTheme();
  const mapDesign = isDark ? darkMap : lightMap;
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const [category, setCategory] = useState("Tất cả");
  const params = useLocalSearchParams<{
    locationId?: string;
    directions?: string;
  }>();
  const requestedLocationId = Number(params.locationId);
  const selectedId = locations.some((place) => place.id === requestedLocationId)
    ? requestedLocationId
    : undefined;
  const [originId, setOriginId] = useState(10);
  const [center, setCenter] = useState(() => {
    const isSelectedPlace = locations.some(
      (place) => place.id === requestedLocationId,
    );
    return isSelectedPlace && params.directions !== "0"
      ? (locationCoordinates[requestedLocationId] ?? campusMap.center)
      : campusMap.center;
  });
  const [userLocation, setUserLocation] = useState<Coordinate | null>(null);
  const [locating, setLocating] = useState(false);
  const showRoute = params.directions === "1";
  const panelKey = `${selectedId}:${showRoute}`;
  const [panelOverride, setPanelOverride] = useState<{ key: string; expanded: boolean } | null>(null);
  const panelExpanded = panelOverride?.key === panelKey ? panelOverride.expanded : !showRoute;
  const [picker, setPicker] = useState<"origin" | "destination" | null>(null);
  const [search, setSearch] = useState("");
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );
  const selected = locations.find((place) => place.id === selectedId);
  const origin = locations.find((place) => place.id === originId)!;
  const nav = useGpxNavigation();
  const navigationActive = nav.active;
  const visiblePlaces = useMemo(
    () =>
      navigationActive
        ? noPlaces
        : category === "Tất cả"
          ? places
          : places.filter(
              (p) =>
                locations.find((l) => l.id === p.id)?.category === category,
            ),
    [navigationActive, category],
  );
  const demoTracks = useMemo(
    () =>
      selectedId !== undefined
        ? gpxTracks.filter(
            (track) =>
              track.originId === originId &&
              track.destinationId === selectedId,
          )
        : [],
    [originId, selectedId],
  );
  // Tính đường trên đồ thị nội bộ trong bộ nhớ, không đợi API định tuyến.
  const route = useMemo(
    () =>
      selectedId !== undefined && showRoute
        ? findCampusRoute(originId, selectedId)
        : null,
    [originId, selectedId, showRoute],
  );
  const results = useMemo(
    () =>
      locations.filter(
        (place) =>
          normalize(place.name).includes(normalize(search)) &&
          (picker !== "origin" || canRoute(place.id)),
      ),
    [search, picker],
  );

  function selectPlace(id: number) {
    nav.stop();
    setPanelOverride(null);
    setCenter(locationCoordinates[id] ?? campusMap.center);
    router.setParams({ locationId: String(id), directions: "0" });
  }
  function showDirections() {
    setPanelOverride(null);
    router.setParams({ directions: "1" });
  }
  function openPicker(mode: "origin" | "destination") {
    setSearch("");
    setPicker(mode);
  }

  async function locate() {
    if (locating) return;
    const id = ++request.current;
    setLocating(true);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      if (!(await Location.requestForegroundPermissionsAsync()).granted) {
        showAlert(
          "Chưa có quyền vị trí",
          "Bạn vẫn có thể chọn điểm xuất phát trong trường.",
        );
        return;
      }
      const position = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("timeout")), 15000);
        }),
      ]);
      if (request.current !== id) return;
      if (!insideCampus(position.coords)) {
        const gate = locationCoordinates[10] ?? campusMap.center;
        setUserLocation(gate);
        setOriginId(10);
        setCenter(gate);
        showAlert(
          "Bạn đang ở ngoài trường",
          "Vị trí của bạn được đặt tại cổng chính. Bạn có thể đổi điểm xuất phát bất cứ lúc nào.",
        );
        return;
      }
      if ((position.coords.accuracy ?? Infinity) > 50) {
        showAlert(
          "Vị trí chưa đủ chính xác",
          "Hãy thử lại ở nơi thoáng hơn hoặc chọn điểm xuất phát trên sơ đồ.",
        );
        return;
      }
      setUserLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      setCenter({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      // Chỉ hiển thị GPS. Không tự nối GPS tới đường bằng đoạn thẳng qua tòa nhà.
      router.setParams({ directions: "0" });
    } catch {
      if (request.current === id)
        showAlert(
          "Chưa lấy được vị trí",
          "Kiểm tra GPS hoặc chọn điểm xuất phát trong trường.",
        );
    } finally {
      if (timer) clearTimeout(timer);
      if (request.current === id) setLocating(false);
    }
  }

  return (
    <SafeAreaView style={[styles.page, isDark && darkMap.page]} edges={["top", "left", "right"]}>
      <View style={styles.mapArea}>
        <CampusMap
          center={center}
          places={visiblePlaces}
          selectedId={navigationActive ? undefined : selectedId}
          userLocation={navigationActive ? null : userLocation}
          onSelect={selectPlace}
          onMapPress={() => setPanelOverride({ key: panelKey, expanded: false })}
          route={nav.track?.route ?? route?.points}
          navigation={nav.camera}
        />
        {!navigationActive && (
          <View style={[styles.controls, !wide && mapDesign.controls]}>
            <Pressable
              style={[styles.round, !wide && mapDesign.control]}
              accessibilityRole="button"
              accessibilityLabel="Vị trí của tôi"
              disabled={locating}
              onPress={locate}
            >
              <Ionicons
                name={locating ? "hourglass-outline" : "locate"}
                size={23}
                color={theme.link}
              />
              {!wide && <Text style={[mapDesign.controlLabel, fontsReady && darkText('600')]}>Vị trí của tôi</Text>}
            </Pressable>
            <Pressable
              style={[styles.round, !wide && mapDesign.control]}
              accessibilityRole="button"
              accessibilityLabel="Xem toàn trường"
              onPress={() => {
                setCenter({ ...campusMap.center });
                nav.stop();
                router.setParams({ locationId: "", directions: "0" });
              }}
            >
              <Ionicons
                name="school-outline"
                size={23}
                color={theme.link}
              />
              {!wide && <Text style={[mapDesign.controlLabel, fontsReady && darkText('600')]}>Về trường</Text>}
            </Pressable>
          </View>
        )}
      </View>

      {navigationActive ? (
        <NavigationOverlay nav={nav} />
      ) : (
        <>
          <View
            style={[styles.topBar, { left: wide && selected && panelExpanded ? 424 : 16 }, !wide && mapDesign.topBar]}
            pointerEvents="box-none"
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tìm kiếm địa điểm trong trường"
              style={[styles.searchBar, mapDesign.search, wide && { width: 380 }]}
              onPress={() => openPicker("destination")}
            >
              <View style={s.grow}>
                <Text style={[mapDesign.eyebrow, fontsReady && darkText('700')]}>ĐẠI HỌC TÂY NGUYÊN</Text>
                <Text style={[mapDesign.searchTitle, fontsReady && darkText('700')]} numberOfLines={1}>{selected?.name ?? 'Bản đồ khuôn viên'}</Text>
              </View>
              <Ionicons name="search" size={19} color={theme.link} />
            </Pressable>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={wide ? { flex: 1 } : mapDesign.filters}
              contentContainerStyle={{ gap: 8, alignItems: "center" }}
            >
              {[
                "Tất cả",
                "Học tập",
                "Giảng đường",
                "Tiện ích",
                "Thể thao",
                "Ký túc xá",
                "Cổng trường",
              ].map((item) => (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  accessibilityState={{ selected: category === item }}
                  onPress={() => setCategory(item)}
                  style={[
                    styles.chip,
                    category === item && styles.activeChip,
                    mapDesign.chip,
                    category === item && mapDesign.activeChip,
                  ]}
                >
                  <Text
                    style={[{
                      color: isDark || category !== item ? theme.text : theme.card,
                      fontWeight: "600",
                      fontSize: 11,
                    }, fontsReady && darkText('600')]}
                  >
                    {item}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
          {isDark && !selected && <View pointerEvents="none" style={darkMap.legend}>
            <Text style={[darkMap.legendTitle, fontsReady && darkText('600')]}>Ranh giới trường · Sơ đồ minh họa</Text>
            {!wide && <Text style={[darkMap.legendHint, fontsReady && darkText()]}>Dùng hai ngón tay để xoay bản đồ trên điện thoại.</Text>}
          </View>}
          {selected && !panelExpanded && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Mở thông tin ${selected.name}`}
              accessibilityState={{ expanded: false }}
              onPress={() => setPanelOverride({ key: panelKey, expanded: true })}
              style={[styles.detailPanel, wide ? styles.compactDesktopPanel : styles.mobilePanel, styles.compactPanel]}
            >
              <View style={pickerStyles.grow}>
                <Text style={styles.compactTitle} numberOfLines={1}>{selected.name}</Text>
                {showRoute && (
                  <Text style={styles.notice} numberOfLines={1}>
                    {route ? `${route.minutes} phút · ${route.meters} m` : "Chưa có tuyến đi bộ phù hợp"}
                  </Text>
                )}
              </View>
              <Ionicons name="chevron-up" size={22} color="#007C91" />
            </Pressable>
          )}
          {selected && panelExpanded && (
            <View
              style={[
                styles.detailPanel,
                wide ? styles.desktopPanel : styles.mobilePanel,
              ]}
            >
              <ScrollView
                key={selected.id}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.hero}>
                  <LocationPhotos locationId={selected.id} />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Đóng chi tiết địa điểm"
                    style={styles.closeDetail}
                    onPress={() => {
                      setPanelOverride(null);
                      router.setParams({ locationId: "", directions: "0" });
                    }}
                  >
                    <Ionicons name="close" size={23} color="#3C4043" />
                  </Pressable>
                </View>
                <View style={styles.detailBody}>
                  <Text style={styles.placeTitle}>{selected.name}</Text>
                  <Text style={styles.categoryText}>
                    {selected.category} · Đại học Tây Nguyên
                  </Text>
                </View>
                <View style={styles.overviewTab}>
                  <Text style={styles.overviewText}>Tổng quan</Text>
                </View>
                <View style={styles.actions}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={!canRoute(selected.id)}
                    style={styles.action}
                    onPress={showDirections}
                  >
                    <View
                      style={[
                        styles.actionCircle,
                        {
                          backgroundColor: canRoute(selected.id)
                            ? "#007F92"
                            : "#94A3B8",
                        },
                      ]}
                    >
                      <Ionicons name="navigate" size={23} color="white" />
                    </View>
                    <Text style={styles.actionLabel}>Đường đi</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.action}
                    onPress={() => openPicker("origin")}
                  >
                    <View style={styles.actionCircle}>
                      <Ionicons
                        name="radio-button-on-outline"
                        size={23}
                        color="#007F92"
                      />
                    </View>
                    <Text style={styles.actionLabel}>Điểm xuất phát</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.action}
                    onPress={() =>
                      router.push({
                        pathname: "/location-detail",
                        params: { id: String(selected.id) },
                      })
                    }
                  >
                    <View style={styles.actionCircle}>
                      <Ionicons
                        name="information-circle-outline"
                        size={23}
                        color="#007F92"
                      />
                    </View>
                    <Text style={styles.actionLabel}>Chi tiết</Text>
                  </Pressable>
                </View>
                <View style={styles.detailBody}>
                  <View style={styles.infoRow}>
                    <Ionicons
                      name="location-outline"
                      size={24}
                      color="#008698"
                    />
                    <Text style={styles.infoText}>567 Lê Duẩn, Đắk Lắk</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="time-outline" size={24} color="#008698" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.infoText}>{selected.hours}</Text>
                      <Text style={styles.categoryText}>
                        Giờ hoạt động tham khảo
                      </Text>
                    </View>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="reader-outline" size={24} color="#008698" />
                    <Text style={styles.infoText}>{selected.description}</Text>
                  </View>
                  {showRoute && (
                    <View style={styles.routeCard}>
                      <Text style={styles.routeTitle}>
                        {route
                          ? `${route.minutes} phút · ${route.meters} m`
                          : "Chưa có tuyến đi bộ phù hợp"}
                      </Text>
                      <Text style={styles.infoText}>
                        {`${origin.name} → ${selected.name}`}
                      </Text>
                      <Text style={styles.notice}>
                        {route
                          ? "Tuyến ngắn nhất theo mạng lối đi trong trường."
                          : "Chưa tìm thấy tuyến phù hợp trong mạng lối đi."}
                      </Text>
                      {demoTracks.length === 0 && (
                        <Text style={styles.notice}>
                          Chưa có track GPS đã ghi cho đúng điểm xuất phát và
                          điểm đến này.
                        </Text>
                      )}
                      {demoTracks.map((demoTrack) => (
                        <View key={demoTrack.id} style={styles.demoTrack}>
                          <Text style={styles.routeTitle}>
                            {origin.name} → {selected.name} ·{" "}
                            {Math.max(
                              1,
                              Math.ceil(
                                demoTrack.totalMeters /
                                  demoTrack.metersPerMinute,
                              ),
                            )}{" "}
                            phút · {demoTrack.totalMeters} m
                          </Text>
                          <Text style={styles.gpxDetails}>
                            Ghi ngày {demoTrack.info.recordedAt} ·{" "}
                            {demoTrack.info.recordedPointCount} điểm GPS ·{" "}
                            {Math.floor(
                              demoTrack.info.recordedDurationSeconds / 60,
                            )}
                            :
                            {String(
                              demoTrack.info.recordedDurationSeconds % 60,
                            ).padStart(2, "0")}
                          </Text>
                          <Text style={styles.gpxDetails}>
                            Tốc độ TB{" "}
                            {demoTrack.info.averageSpeedKmh.toFixed(1)} km/h ·
                            tối đa {demoTrack.info.maximumSpeedKmh.toFixed(1)}{" "}
                            km/h
                          </Text>
                          <Text style={styles.gpxDetails}>
                            Độ cao GPS: {demoTrack.info.minimumElevationMeters}–
                            {demoTrack.info.maximumElevationMeters} m
                          </Text>
                          <Pressable
                            accessibilityRole="button"
                            style={styles.startNavigationButton}
                            onPress={() => nav.start(demoTrack)}
                          >
                            <Ionicons name="navigate" size={19} color="#fff" />
                            <Text style={styles.startNavigationText}>
                              Mô phỏng điều hướng 3D
                            </Text>
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </ScrollView>
            </View>
          )}

          <Modal
            visible={picker !== null}
            transparent
            animationType="slide"
            onRequestClose={() => setPicker(null)}
          >
            <View style={[styles.backdrop, !isDark && lightPicker.backdrop]}>
              <SafeAreaView style={[styles.picker, !isDark && lightPicker.panel]}>
                <View style={s.between}>
                  <Text style={pickerStyles.heading}>
                    {picker === "origin"
                      ? "Điểm xuất phát"
                      : "Điểm đến trong trường"}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Đóng danh sách"
                    onPress={() => setPicker(null)}
                    style={{ padding: 12 }}
                  >
                    <Ionicons
                      name="close"
                      size={24}
                      color={theme.text}
                    />
                  </Pressable>
                </View>
                <TextInput
                  accessibilityLabel="Tìm địa điểm"
                  value={search}
                  onChangeText={setSearch}
                  style={[pickerStyles.input, !isDark && lightPicker.input]}
                  placeholder="Thư viện, nhà số 9, cổng chính..."
                  placeholderTextColor={theme.muted}
                />
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  style={{ marginTop: 10 }}
                  contentContainerStyle={!isDark && lightPicker.results}
                >
                  {results.length === 0 && (
                    <Text style={pickerStyles.muted}>Không tìm thấy địa điểm.</Text>
                  )}
                  {results.map((place) => (
                    <Pressable
                      key={place.id}
                      accessibilityRole="button"
                      style={[styles.result, !isDark && lightPicker.result]}
                      onPress={() => {
                        if (picker === "origin") {
                          setOriginId(place.id);
                          showDirections();
                        } else selectPlace(place.id);
                        setPicker(null);
                      }}
                    >
                      {isDark ? <Ionicons
                        name="location-outline"
                        color={theme.link}
                        size={22}
                      /> : <View style={lightPicker.pin}>
                        <Image source={require('@/assets/light-ui/picker-pin.svg')} style={{ width: 17, height: 17 }} />
                      </View>}
                      <View style={s.grow}>
                        <Text style={pickerStyles.label}>{place.name}</Text>
                        <Text style={[pickerStyles.muted, !isDark && lightPicker.detail]}>
                          {canRoute(place.id)
                            ? place.category
                            : "Chưa có dữ liệu lối đi"}
                        </Text>
                      </View>
                      {!isDark && <Image source={require('@/assets/light-ui/picker-chevron.svg')} style={{ width: 16, height: 16 }} />}
                    </Pressable>
                  ))}
                </ScrollView>
              </SafeAreaView>
            </View>
          </Modal>
        </>
      )}
    </SafeAreaView>
  );
}

const baseStyles = StyleSheet.create({
  topBar: {
    position: "absolute",
    top: 16,
    right: 16,
    flexDirection: "row",
    gap: 16,
    zIndex: 20,
  },
  searchBar: {
    width: 380,
    maxWidth: "100%",
    backgroundColor: "white",
    borderRadius: 32,
    padding: 17,
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
    elevation: 5,
    boxShadow: "0px 2px 8px #0002",
  },
  chip: {
    backgroundColor: "white",
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: "#DADCE0",
  },
  activeChip: { backgroundColor: "#D9F4F8", borderColor: "#007C91" },
  detailPanel: {
    position: "absolute",
    backgroundColor: "white",
    overflow: "hidden",
    zIndex: 15,
    elevation: 6,
    boxShadow: "0px 4px 18px #0002",
  },
  desktopPanel: { top: 16, bottom: 16, left: 16, width: 392, borderRadius: 24 },
  compactDesktopPanel: { bottom: 16, left: 16, width: 392, borderRadius: 24 },
  compactPanel: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingVertical: 10 },
  compactTitle: { color: "#202124", fontSize: 16, fontWeight: "700" },
  mobilePanel: {
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: "58%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  hero: { height: 200, backgroundColor: "#E5F3F0" },
  closeDetail: {
    position: "absolute",
    top: 12,
    right: 12,
    borderRadius: 22,
    backgroundColor: "white",
    padding: 9,
  },
  detailBody: { padding: 24, gap: 20 },
  placeTitle: { fontSize: 25, color: "#202124", fontWeight: "600" },
  categoryText: { color: "#70757A", fontSize: 13, marginTop: 4 },
  overviewTab: {
    borderBottomWidth: 1,
    borderColor: "#DADCE0",
    alignItems: "center",
  },
  overviewText: {
    color: "#008698",
    fontWeight: "600",
    fontSize: 15,
    padding: 15,
    borderBottomWidth: 3,
    borderColor: "#008698",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderColor: "#E8EAED",
  },
  action: { alignItems: "center", gap: 9, flex: 1 },
  actionCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#D1F6FF",
  },
  actionLabel: { color: "#006577", fontSize: 12, textAlign: "center" },
  infoRow: { flexDirection: "row", gap: 18, alignItems: "flex-start" },
  infoText: { flexShrink: 1, fontSize: 14, lineHeight: 23, color: "#3C4043" },
  routeCard: {
    backgroundColor: "#EDF8F8",
    padding: 16,
    borderRadius: 16,
    gap: 8,
  },
  demoTrack: {
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#CDE7EA",
  },
  startNavigationButton: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 24,
    backgroundColor: "#1A73E8",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  startNavigationText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  gpxDetails: { color: "#3C4043", fontSize: 13, lineHeight: 19 },
  routeTitle: { color: "#007C91", fontSize: 18, fontWeight: "700" },
  page: { flex: 1, backgroundColor: "#F8FAFC" },
  mapArea: { flex: 1, minHeight: 200 },
  controls: { position: "absolute", right: 12, bottom: 20, gap: 10 },
  round: {
    width: 46,
    height: 46,
    backgroundColor: "#fff",
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  notice: { color: "#92400E", fontSize: 12, lineHeight: 17 },
  backdrop: { flex: 1, backgroundColor: "#0006", justifyContent: "flex-end" },
  picker: {
    height: "75%",
    backgroundColor: "#fff",
    padding: 18,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  result: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
  },
});

function makeMapStyles(c: typeof darkColors | typeof lightColors) {
  return StyleSheet.create({
    page: { backgroundColor: c.background },
    topBar: { top: 8, left: 12, right: 12, flexDirection: 'column', gap: 7 },
    search: { width: '100%', minHeight: 54, borderRadius: 15, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, paddingHorizontal: 12, paddingVertical: 8, elevation: 0, boxShadow: 'none' },
    eyebrow: { color: c.accent, fontSize: 9, lineHeight: 13, fontWeight: '700' },
    searchTitle: { color: c.text, fontSize: 16, lineHeight: 22, fontWeight: '700' },
    filters: { flexGrow: 0 },
    chip: { minHeight: 44, justifyContent: 'center', borderRadius: 12, paddingHorizontal: 11, paddingVertical: 8, backgroundColor: c.card, borderColor: c.border },
    activeChip: { backgroundColor: c.primary, borderColor: c.primary },
    controls: { left: 14, top: 124, right: 'auto', bottom: 'auto', alignItems: 'flex-start', gap: 5 },
    control: { width: 'auto', minHeight: 44, height: 'auto', paddingHorizontal: 10, flexDirection: 'row', gap: 7, borderRadius: 11, elevation: 0 },
    controlLabel: { color: c.text, fontSize: 11, fontWeight: '600' },
    legend: { position: 'absolute', left: 12, right: 12, bottom: 12, padding: 12, gap: 4, borderRadius: 15, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    legendTitle: { color: c.link, fontSize: 12, fontWeight: '600' },
    legendHint: { color: c.muted, fontSize: 11 },
});
}

const darkMap = makeMapStyles(darkColors);
const lightMap = makeMapStyles(lightColors);

const lightPicker = StyleSheet.create({
    backdrop: { backgroundColor: '#17294570', paddingHorizontal: 12, paddingBottom: 24 },
    panel: { maxWidth: 540, width: '100%', height: '60%', alignSelf: 'center', borderRadius: 16, padding: 12, backgroundColor: lightColors.card },
    input: { borderColor: lightColors.inputBorder, borderRadius: 13 },
    results: { gap: 8 },
    result: { minHeight: 62, padding: 12, borderWidth: 1, borderRadius: 14, borderColor: lightColors.border, backgroundColor: lightColors.subtle },
    pin: { width: 34, alignItems: 'center', justifyContent: 'center' },
    detail: { fontSize: 12, lineHeight: 17 },
});
