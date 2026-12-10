import React from 'react';
import { Tabs } from 'expo-router';
import { BottomTabBar } from '../../components/stockmate/BottomTabBar';
import { useColors } from '../../theme/ThemeProvider';
export default function TabLayout() {
  const colors = useColors();
  return <Tabs screenOptions={{ headerShown: false, tabBarHideOnKeyboard: true, animation: 'fade', sceneStyle: { backgroundColor: colors.background } }} tabBar={props => <BottomTabBar {...props} />}>
    <Tabs.Screen name="index" options={{ title: 'Home' }} />
    <Tabs.Screen name="inventory" options={{ title: 'Stock' }} />
    <Tabs.Screen name="sales" options={{ title: 'Sales' }} />
    <Tabs.Screen name="more" options={{ title: 'More' }} />
  </Tabs>;
}
