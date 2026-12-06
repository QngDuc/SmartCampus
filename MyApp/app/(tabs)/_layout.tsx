import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/components/theme-provider';
import { darkColors, darkText } from '@/constants/dark-ui';

const darkTabIcons = {
  home: [require('@/assets/dark-ui/tab-home.svg'), require('@/assets/dark-ui/tab-home-on.svg')],
  grades: [require('@/assets/dark-ui/tab-grades.svg'), require('@/assets/dark-ui/tab-grades-on.svg')],
  schedule: [require('@/assets/dark-ui/tab-schedule.svg'), require('@/assets/dark-ui/tab-schedule-on.svg')],
  map: [require('@/assets/dark-ui/tab-map.svg'), require('@/assets/dark-ui/tab-map-on.svg')],
  profile: [require('@/assets/dark-ui/tab-profile.svg'), require('@/assets/dark-ui/tab-profile-on.svg')],
};

function DarkTabIcon({ tab, focused }: { tab: keyof typeof darkTabIcons; focused: boolean }) {
  return <View style={[styles.icon, focused && styles.active]}>
    <Image source={darkTabIcons[tab][focused ? 1 : 0]} style={styles.image} />
  </View>;
}

const styles = StyleSheet.create({
  icon: { width: 44, height: 28, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  active: { backgroundColor: darkColors.subtle },
  image: { width: 19, height: 19 },
});

// 5 tab chính đúng như ảnh thiết kế: Trang chủ, Điểm, TKB, Bản đồ, Hồ sơ
export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { colors, isDark, darkFontsReady } = useAppTheme();
  const activeTintColor = isDark ? darkColors.accent : colors.primary;
  const inactiveTintColor = colors.muted;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: activeTintColor,
        tabBarInactiveTintColor: inactiveTintColor,
        tabBarStyle: {
          backgroundColor: isDark ? colors.background : colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 68 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          ...(darkFontsReady ? darkText('500') : undefined),
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Trang chủ',
          tabBarIcon: ({ focused }) => isDark ? <DarkTabIcon tab="home" focused={focused} /> : (
            <Ionicons name={focused ? 'home' : 'home-outline'} color={focused ? activeTintColor : inactiveTintColor} size={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="grades"
        options={{
          title: 'Điểm',
          tabBarIcon: ({ focused }) => isDark ? <DarkTabIcon tab="grades" focused={focused} /> : (
            <Ionicons name={focused ? 'stats-chart' : 'stats-chart-outline'} color={focused ? activeTintColor : inactiveTintColor} size={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="schedule"
        options={{
          title: 'TKB',
          tabBarIcon: ({ focused }) => isDark ? <DarkTabIcon tab="schedule" focused={focused} /> : (
            <Ionicons name={focused ? 'calendar' : 'calendar-outline'} color={focused ? activeTintColor : inactiveTintColor} size={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Bản đồ',
          tabBarIcon: ({ focused }) => isDark ? <DarkTabIcon tab="map" focused={focused} /> : (
            <Ionicons name={focused ? 'map' : 'map-outline'} color={focused ? activeTintColor : inactiveTintColor} size={22} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Hồ sơ',
          tabBarIcon: ({ focused }) => isDark ? <DarkTabIcon tab="profile" focused={focused} /> : (
            <Ionicons name={focused ? 'person' : 'person-outline'} color={focused ? activeTintColor : inactiveTintColor} size={22} />
          ),
        }}
      />
      <Tabs.Screen name="events" options={{ href: null }} />
      <Tabs.Screen name="explore" options={{ href: null }} />
    </Tabs>
  );
}
