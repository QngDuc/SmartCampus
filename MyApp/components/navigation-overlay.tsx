import { useAdaptiveStyles, useAppTheme } from '@/components/theme-provider';
import { brandYellow } from '@/constants/dark-ui';
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { formatDistance } from "@/data/navigationSteps";
import type { GpxNavigation } from "@/hooks/use-gpx-navigation";

export default function NavigationOverlay({ nav }: { nav: GpxNavigation }) {
  const styles = useAdaptiveStyles(baseStyles);
  const { colors } = useAppTheme();
  const { track, next } = nav;
  if (!track || !next) return null;
  const { step, following, distance } = next;
  const turn = Math.max(-150, Math.min(150, step.turn));
  const title = nav.arrived ? `Bạn đã đến ${track.toName}` : step.text;
  return (
    <>
      <View style={[styles.banner, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <View style={styles.main}>
          <View style={styles.text}>
            <Text style={[styles.eyebrow, { color: colors.link }]}>MÔ PHỎNG GPX</Text>
            <Text style={styles.title}>Bản đồ khuôn viên</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thoát mô phỏng chỉ đường"
            onPress={nav.stop}
            style={styles.close}
          >
            <Ionicons name="close" size={22} color={colors.link} />
          </Pressable>
        </View>
      </View>
      <View style={[styles.sheet, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <View style={styles.handle} />
        <Text style={styles.title}>Mô phỏng tuyến đường</Text>
        <Text style={styles.meta}>
          {track.fromName} → {track.toName} · Dữ liệu GPX
        </Text>
        <View style={styles.stepRow}>
          <View style={baseStyles.stepIcon}>
            {step.end || nav.arrived ? (
              <Ionicons name="flag" size={20} color="#142E47" />
            ) : (
              <Ionicons
                name="arrow-up"
                size={22}
                color="#142E47"
                style={{ transform: [{ rotate: `${turn}deg` }] }}
              />
            )}
          </View>
          <View style={styles.text}>
            <Text style={styles.instruction} numberOfLines={2}>
              {nav.arrived ? title : `${formatDistance(distance)} · ${title}`}
            </Text>
            {following && !nav.arrived && (
              <Text style={styles.meta}>Sau đó: {following.text}</Text>
            )}
          </View>
        </View>
        <Text style={styles.meta}>
          {nav.arrived
            ? "Đã đến nơi"
            : `Còn ${nav.remaining} m · Khoảng ${nav.minutes} phút · ${track.paceLabel}`}
        </Text>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Tiến trình mô phỏng"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(nav.progress * 100)}
          style={[styles.track, { backgroundColor: colors.subtle }]}
        >
          <View style={[styles.fill, { backgroundColor: colors.primary, width: `${nav.progress * 100}%` }]} />
        </View>
        <Pressable
          accessibilityRole="button"
          style={[styles.end, { backgroundColor: colors.primary }]}
          onPress={nav.stop}
        >
          <Text style={[styles.endText, { color: '#fff' }]}>Kết thúc mô phỏng</Text>
        </Pressable>
      </View>
    </>
  );
}

const baseStyles = StyleSheet.create({
  banner: {
    position: "absolute",
    top: 8,
    left: 12,
    right: 12,
    zIndex: 25,
    borderRadius: 17,
    borderWidth: 1,
    elevation: 4,
    boxShadow: "0px 2px 8px #0002",
  },
  main: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 6 },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  text: { flex: 1, gap: 2 },
  eyebrow: { fontSize: 10, lineHeight: 14, fontWeight: "700" },
  title: { color: "#0F172A", fontSize: 17, lineHeight: 23, fontWeight: "700" },
  instruction: { color: "#0F172A", fontSize: 14, fontWeight: "600" },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: brandYellow },
  sheet: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 10,
    zIndex: 25,
    padding: 14,
    gap: 8,
    borderRadius: 24,
    borderWidth: 1,
    elevation: 5,
    boxShadow: "0px 3px 12px #0002",
  },
  handle: { width: 34, height: 4, borderRadius: 2, backgroundColor: "#7693AC" },
  meta: { color: "#475569", fontSize: 12, lineHeight: 17 },
  track: {
    height: 5,
    borderRadius: 3,
    overflow: "hidden",
  },
  fill: { height: "100%" },
  end: {
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  endText: { fontWeight: "600", fontSize: 14, textAlign: "center" },
});
