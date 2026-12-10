import { useAdaptiveStyles, useAppTheme } from '@/components/theme-provider';
import { brandYellow, darkColors, darkText } from '@/constants/dark-ui';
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
    <SafeAreaView style={[styles.page, mapDesign.page]} edges={["top", "left", "right"]}>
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
              style={[styles.round, mapDesign.control, mapDesign.locateControl, !wide && mapDesign.labeledControl]}
              accessibilityRole="button"
              accessibilityLabel="Vị trí của tôi"
              disabled={locating}
              onPress={locate}
            >
              <Ionicons
                name={locating ? "hourglass-outline" : "locate"}
                size={23}
                color={lightColors.text}
              />
              {!wide && <Text style={[mapDesign.locateLabel, fontsReady && darkText('600')]}>Vị trí của tôi</Text>}
            </Pressable>
            <Pressable
              style={[styles.round, mapDesign.control, !wide && mapDesign.labeledControl]}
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
                <Text style={[mapDesign.searchTitle, fontsReady && darkText('700')]} numberOfLines={1}>Bản đồ khuôn viên</Text>
              </View>
              <View style={mapDesign.searchIcon}>
                <Ionicons name="search-outline" size={19} color="#fff" />
              </View>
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
                      color: category === item ? "#fff" : theme.text,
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
          {!selected && <View pointerEvents="none" style={mapDesign.legend}>
            <Text style={[mapDesign.legendTitle, fontsReady && darkText('600')]}>Ranh giới trường · Sơ đồ minh họa</Text>
            {!wide && <Text style={[mapDesign.legendHint, fontsReady && darkText()]}>Dùng hai ngón tay để xoay bản đồ trên điện thoại.</Text>}
          </View>}
          {selected && !panelExpanded && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Mở thông tin ${selected.name}`}
              accessibilityState={{ expanded: false }}
              onPress={() => setPanelOverride({ key: panelKey, expanded: true })}
              style={[styles.detailPanel, wide ? styles.compactDesktopPanel : styles.mobilePanel, mapDesign.panel, styles.compactPanel]}
            >
              <View style={mapDesign.handle} />
              <View style={styles.panelHeading}>
                <Text style={[styles.placeTitle, pickerStyles.grow]} numberOfLines={2}>
                  {showRoute ? `Đi bộ đến ${selected.name}` : selected.name}
                </Text>
                <Ionicons name="chevron-up" size={20} color={theme.link} />
              </View>
              {showRoute && (
                <Text style={styles.categoryText}>
                  {route ? `${route.meters} m · Khoảng ${route.minutes} phút · Từ ${origin.name}` : "Chưa có tuyến đi bộ phù hợp"}
                </Text>
              )}
              <View style={mapDesign.primaryButton}>
                <Text style={[mapDesign.primaryLabel, fontsReady && darkText('600')]}>
                  {showRoute ? "Xem chi tiết tuyến" : "Xem địa điểm"}
                </Text>
              </View>
            </Pressable>
          )}
          {selected && panelExpanded && (
            <View
              style={[
                styles.detailPanel,
                wide ? styles.desktopPanel : styles.mobilePanel,
                mapDesign.panel,
              ]}
            >
              <ScrollView
                key={selected.id}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.detailHeader}>
                  <View style={mapDesign.handle} />
                  <View style={styles.panelHeading}>
                    <Text style={[styles.placeTitle, pickerStyles.grow]}>
                      {showRoute ? `Đi bộ đến ${selected.name}` : selected.name}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Đóng chi tiết địa điểm"
                      style={styles.closeDetail}
                      onPress={() => {
                        setPanelOverride(null);
                        router.setParams({ locationId: "", directions: "0" });
                      }}
                    >
                      <Ionicons name="close" size={20} color={theme.link} />
                    </Pressable>
                  </View>
                  <Text style={styles.categoryText}>
                    {selected.category} · Đại học Tây Nguyên
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !canRoute(selected.id) }}
                    disabled={!canRoute(selected.id)}
                    style={[mapDesign.primaryButton, !canRoute(selected.id) && styles.disabledButton]}
                    onPress={showDirections}
                  >
                    <Text style={[mapDesign.primaryLabel, fontsReady && darkText('600')]}>Chỉ đường</Text>
                  </Pressable>
                </View>
                <View style={styles.actions}>
                  <Pressable
                    accessibilityRole="button"
                    style={[styles.action, mapDesign.secondaryButton]}
                    onPress={() => openPicker("origin")}
                  >
                    <Ionicons name="radio-button-on-outline" size={18} color={theme.link} />
                    <Text style={styles.actionLabel}>Điểm xuất phát</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    style={[styles.action, mapDesign.secondaryButton]}
                    onPress={() =>
                      router.push({
                        pathname: "/location-detail",
                        params: { id: String(selected.id) },
                      })
                    }
                  >
                    <Ionicons name="information-circle-outline" size={18} color={theme.link} />
                    <Text style={styles.actionLabel}>Chi tiết</Text>
                  </Pressable>
                </View>
                <View style={styles.detailBody}>
                  {showRoute && (
                    <View style={[styles.routeCard, mapDesign.routeCard]}>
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
                            style={mapDesign.primaryButton}
                            onPress={() => nav.start(demoTrack)}
                          >
                            <Ionicons name="navigate" size={19} color="#fff" />
                            <Text style={[mapDesign.primaryLabel, fontsReady && darkText('600')]}>
                              Mô phỏng GPX
                            </Text>
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  )}
                  <View style={styles.hero}>
                    <LocationPhotos locationId={selected.id} />
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="location-outline" size={20} color={theme.link} />
                    <Text style={styles.infoText}>567 Lê Duẩn, Đắk Lắk</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="time-outline" size={20} color={theme.link} />
                    <View style={pickerStyles.grow}>
                      <Text style={styles.infoText}>{selected.hours}</Text>
                      <Text style={styles.categoryText}>Giờ hoạt động tham khảo</Text>
                    </View>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="reader-outline" size={20} color={theme.link} />
                    <Text style={styles.infoText}>{selected.description}</Text>
                  </View>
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
            <View style={styles.backdrop}>
              <SafeAreaView style={[styles.picker, mapDesign.panel]}>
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
                  style={[pickerStyles.input, mapDesign.pickerInput]}
                  placeholder="Thư viện, nhà số 9, cổng chính..."
                  placeholderTextColor={theme.muted}
                />
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  style={{ marginTop: 10 }}
                  contentContainerStyle={styles.results}
                >
                  {results.length === 0 && (
                    <Text style={pickerStyles.muted}>Không tìm thấy địa điểm.</Text>
                  )}
                  {results.map((place) => (
                    <Pressable
                      key={place.id}
                      accessibilityRole="button"
                      style={[styles.result, mapDesign.result]}
                      onPress={() => {
                        if (picker === "origin") {
                          setOriginId(place.id);
                          showDirections();
                        } else selectPlace(place.id);
                        setPicker(null);
                      }}
                    >
                      <View style={mapDesign.resultIcon}>
                        <Ionicons name="location-outline" color={theme.link} size={19} />
                      </View>
                      <View style={s.grow}>
                        <Text style={pickerStyles.label}>{place.name}</Text>
                        <Text style={pickerStyles.muted}>
                          {canRoute(place.id)
                            ? place.category
                            : "Chưa có dữ liệu lối đi"}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" color={theme.link} size={17} />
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
  compactPanel: { gap: 8, paddingHorizontal: 14, paddingVertical: 11 },
  mobilePanel: {
    bottom: 10,
    left: 12,
    right: 12,
    maxHeight: "58%",
    borderRadius: 24,
  },
  hero: { height: 180, borderRadius: 14, overflow: "hidden", backgroundColor: "#EFF6FF" },
  detailHeader: { paddingHorizontal: 14, paddingTop: 11, gap: 4 },
  panelHeading: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 36 },
  closeDetail: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  detailBody: { padding: 14, gap: 12 },
  placeTitle: { fontSize: 17, lineHeight: 23, color: "#0F172A", fontWeight: "700" },
  categoryText: { color: "#475569", fontSize: 12, lineHeight: 17 },
  actions: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  action: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    paddingHorizontal: 8,
    gap: 6,
  },
  actionLabel: { color: "#1D4ED8", fontSize: 12, fontWeight: "600", textAlign: "center", flexShrink: 1 },
  infoRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  infoText: { flexShrink: 1, fontSize: 13, lineHeight: 19, color: "#334155" },
  routeCard: {
    padding: 12,
    borderRadius: 14,
    gap: 6,
  },
  demoTrack: {
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#CBD5E1",
  },
  disabledButton: { opacity: 0.45 },
  gpxDetails: { color: "#475569", fontSize: 12, lineHeight: 17 },
  routeTitle: { color: "#0F172A", fontSize: 16, fontWeight: "700" },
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
  notice: { color: "#475569", fontSize: 12, lineHeight: 17 },
  backdrop: { flex: 1, backgroundColor: "#142E4766", justifyContent: "flex-end", paddingHorizontal: 12, paddingBottom: 16 },
  picker: {
    height: "60%",
    width: "100%",
    maxWidth: 540,
    alignSelf: "center",
    padding: 12,
    borderRadius: 24,
  },
  results: { gap: 8 },
  result: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    minHeight: 62,
    borderRadius: 15,
    borderWidth: 1,
  },
});

function makeMapStyles(c: typeof darkColors | typeof lightColors) {
  return StyleSheet.create({
    page: { backgroundColor: c.background },
    topBar: { top: 8, left: 12, right: 12, flexDirection: 'column', gap: 7 },
    search: { width: '100%', minHeight: 58, borderRadius: 17, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, paddingHorizontal: 14, paddingVertical: 6 },
    searchIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary },
    eyebrow: { color: c.link, fontSize: 10, lineHeight: 14, fontWeight: '700' },
    searchTitle: { color: c.text, fontSize: 17, lineHeight: 23, fontWeight: '700' },
    filters: { flexGrow: 0 },
    chip: { minHeight: 44, justifyContent: 'center', borderRadius: 12, paddingHorizontal: 11, paddingVertical: 8, backgroundColor: c.card, borderColor: c.border },
    activeChip: { backgroundColor: c.primary, borderColor: c.primary },
    controls: { right: 12, top: 128, bottom: 'auto', alignItems: 'flex-end', gap: 5 },
    control: { backgroundColor: c.card, borderColor: c.border },
    labeledControl: { width: 'auto', minHeight: 44, height: 'auto', paddingHorizontal: 10, flexDirection: 'row', gap: 7, borderRadius: 14 },
    locateControl: { backgroundColor: brandYellow, borderColor: '#C9BB08' },
    controlLabel: { color: c.text, fontSize: 11, fontWeight: '600' },
    locateLabel: { color: lightColors.text, fontSize: 11, fontWeight: '600' },
    legend: { position: 'absolute', left: 12, right: 72, maxWidth: 420, bottom: 24, padding: 14, gap: 4, borderRadius: 24, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    legendTitle: { color: c.link, fontSize: 12, fontWeight: '600' },
    legendHint: { color: c.muted, fontSize: 11 },
    panel: { backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
    handle: { width: 34, height: 4, borderRadius: 2, backgroundColor: '#7693AC' },
    primaryButton: { minHeight: 48, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: c.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    primaryLabel: { color: '#fff', fontSize: 14, fontWeight: '600', textAlign: 'center', flexShrink: 1 },
    secondaryButton: { minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.subtle },
    routeCard: { backgroundColor: c.subtle },
    pickerInput: { borderColor: c.border, borderRadius: 13, color: c.text, backgroundColor: c.input },
    result: { borderColor: c.border, backgroundColor: c.subtle },
    resultIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' },
  });
}

const darkMap = makeMapStyles(darkColors);
const lightMap = makeMapStyles(lightColors);
