/**
 * apps/mobile/src/app/(provider-tabs)/_layout.tsx
 *
 * Provider Floating Black Pill Bottom Navigation
 * Same design as customer tabs but with provider-specific screens:
 * Dashboard | My Jobs | Messages | Profile
 */

import React, { useEffect, useRef } from 'react';
import { Redirect, Tabs } from 'expo-router';
import { Platform, StyleSheet, View, Pressable, Dimensions, Animated, Keyboard } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { colors } from '../../theme';

const { width } = Dimensions.get('window');
const TAB_BAR_MARGIN = 20;
const TAB_BAR_WIDTH = width - TAB_BAR_MARGIN * 2;

function CustomTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets();
  const activeIndex = state.index;
  const visibleRoutes = state.routes;
  const tabWidth = TAB_BAR_WIDTH / visibleRoutes.length;

  const translateX = useRef(new Animated.Value(activeIndex * tabWidth)).current;

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: activeIndex * tabWidth,
      useNativeDriver: true,
      bounciness: 12,
      speed: 12,
    }).start();
  }, [activeIndex]);

  // Hide tab bar when keyboard is open
  const [keyboardOpen, setKeyboardOpen] = React.useState(false);
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboardOpen(true),
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardOpen(false),
    );
    return () => { showSub.remove(); hideSub.remove(); };
  }, []);

  if (keyboardOpen) return null;

  return (
    <View style={[styles.tabBarContainer, { bottom: Platform.OS === 'ios' ? Math.max(insets.bottom, 16) : 16 }]}>
      <Animated.View style={[styles.activeIndicatorContainer, { width: tabWidth }, { transform: [{ translateX }] }]}>
        <View style={styles.cutoutWrapper}>
          <View style={styles.activeCircle} />
        </View>
      </Animated.View>

      {visibleRoutes.map((route: any, index: number) => {
        const isFocused = activeIndex === index;

        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        let iconName = '';
        if (route.name === 'provider-dashboard') iconName = isFocused ? 'home' : 'home-outline';
        if (route.name === 'provider-jobs') iconName = isFocused ? 'briefcase' : 'briefcase-outline';
        if (route.name === 'provider-messages') iconName = isFocused ? 'chatbubbles' : 'chatbubbles-outline';
        if (route.name === 'provider-profile') iconName = isFocused ? 'person' : 'person-outline';

        return (
          <Pressable key={route.key} onPress={onPress} style={styles.tabItem}>
            <View style={[styles.iconContainer, isFocused && styles.iconContainerFocused]}>
              <Ionicons name={iconName as any} size={24} color={isFocused ? '#0B0B0B' : '#A1A1AA'} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function ProviderTabsLayout() {
  const { session, profile } = useAuthStore();

  // Not logged in → go to home as guest
  if (!session) {
    return <Redirect href="/(tabs)/home" />;
  }

  // Logged in but not a provider → send to customer home
  if (profile?.role && profile.role !== 'provider') {
    return <Redirect href="/(tabs)/home" />;
  }

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false, animation: 'shift' }}
    >
      <Tabs.Screen name="provider-dashboard" />
      <Tabs.Screen name="provider-jobs" />
      <Tabs.Screen name="provider-messages" />
      <Tabs.Screen name="provider-profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    left: TAB_BAR_MARGIN, right: TAB_BAR_MARGIN,
    height: 64,
    backgroundColor: '#18181B',
    borderRadius: 32,
    flexDirection: 'row',
    elevation: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3, shadowRadius: 16,
    borderWidth: 1, borderColor: '#27272A',
  },
  tabItem: {
    flex: 1, height: 64,
    alignItems: 'center', justifyContent: 'center',
    zIndex: 2,
  },
  iconContainer: {
    alignItems: 'center', justifyContent: 'center',
    width: 44, height: 44,
  },
  iconContainerFocused: {
    transform: [{ translateY: -16 }],
  },
  activeIndicatorContainer: {
    position: 'absolute', height: 64, top: 0,
    alignItems: 'center', justifyContent: 'flex-start',
    zIndex: 1,
  },
  cutoutWrapper: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: colors.background,
    marginTop: -16,
    alignItems: 'center', justifyContent: 'center',
  },
  activeCircle: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: colors.tabActive,
    shadowColor: '#FFC21A', shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65, shadowRadius: 12, elevation: 8,
  },
});
