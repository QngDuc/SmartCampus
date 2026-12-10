import { Tabs } from 'expo-router';
import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/components/theme-provider';
import { brandYellow, darkText } from '@/constants/dark-ui';

const darkTabIcons = {
  home: [require('@/assets/dark-ui/tab-home.svg'), require('@/assets/dark-ui/tab-home-on.svg')],
  grades: [require('@/assets/dark-ui/tab-grades.svg'), require('@/assets/dark-ui/tab-grades-on.svg')],
  schedule: [require('@/assets/dark-ui/tab-schedule.svg'), require('@/assets/dark-ui/tab-schedule-on.svg')],
  map: [require('@/assets/dark-ui/tab-map.svg'), require('@/assets/dark-ui/tab-map-on.svg')],
  profile: [require('@/assets/dark-ui/tab-profile.svg'), require('@/assets/dark-ui/tab-profile-on.svg')],
};

const lightTabIcons = {
  home: [require('@/assets/light-ui/tab-home.svg'), require('@/assets/light-ui/tab-home-on.svg')],
  grades: [require('@/assets/light-ui/tab-grades.svg'), require('@/assets/light-ui/tab-grades-on.svg')],
  schedule: [require('@/assets/light-ui/tab-schedule.svg'), require('@/assets/light-ui/tab-schedule-on.svg')],
  map: [require('@/assets/light-ui/tab-map.svg'), require('@/assets/light-ui/tab-map-on.svg')],
  profile: [require('@/assets/light-ui/tab-profile.svg'), require('@/assets/light-ui/tab-profile-on.svg')],
};

function TabIcon({ tab, focused }: { tab: keyof typeof darkTabIcons; focused: boolean }) {
  const { isDark } = useAppTheme();
  const icons = isDark ? darkTabIcons : lightTabIcons;
  return <Image source={icons[tab][focused ? 1 : 0]} style={styles.image} tintColor={focused ? brandYellow : '#FFFFFF'} />;
}

const styles = StyleSheet.create({
  tab: { marginHorizontal: 3, borderRadius: 18, overflow: 'hidden' },
  image: { width: 19, height: 19 },
});

// 5 tab chính đúng như ảnh thiết kế: Trang chủ, Điểm, TKB, Bản đồ, Hồ sơ
export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { colors, fontsReady } = useAppTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#FFFFFF',
        tabBarInactiveTintColor: '#FFFFFF',
        tabBarActiveBackgroundColor: '#104A80',
        tabBarItemStyle: styles.tab,
        tabBarStyle: {
          backgroundColor: colors.primary,
          borderTopColor: '#104A80',
          borderTopWidth: 1,
          height: 65 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 4,
          paddingHorizontal: 7,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          ...(fontsReady ? darkText('500') : undefined),
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Trang chủ',
          tabBarIcon: ({ focused }) => <TabIcon tab="home" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="grades"
        options={{
          title: 'Điểm',
          tabBarIcon: ({ focused }) => <TabIcon tab="grades" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="schedule"
        options={{
          title: 'TKB',
          tabBarIcon: ({ focused }) => <TabIcon tab="schedule" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Bản đồ',
          tabBarIcon: ({ focused }) => <TabIcon tab="map" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Hồ sơ',
          tabBarIcon: ({ focused }) => <TabIcon tab="profile" focused={focused} />,
        }}
      />
      <Tabs.Screen name="events" options={{ href: null }} />
      <Tabs.Screen name="explore" options={{ href: null }} />
    </Tabs>
  );
}
