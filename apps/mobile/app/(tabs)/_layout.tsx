import { Tabs } from 'expo-router';
import { COLORS } from '../../src/constants/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: COLORS.brandPrimary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: { backgroundColor: COLORS.bgSurface, borderTopColor: COLORS.border },
        headerStyle: { backgroundColor: COLORS.bgSurface },
        headerTintColor: COLORS.textPrimary,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Pustaka Doa',
          tabBarLabel: 'Pustaka',
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Progres Hafalan',
          tabBarLabel: 'Progres',
        }}
      />
    </Tabs>
  );
}
