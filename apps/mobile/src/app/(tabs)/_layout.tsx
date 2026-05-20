/**
 * apps/mobile/src/app/(tabs)/_layout.tsx
 *
 * Floating Black Pill Bottom Navigation — new_design.md §10
 *
 * Specs:
 *   - Floating black rounded pill (border-radius 38px)
 *   - Dark gradient background: #1C1C1C → #0F0F0F
 *   - 4 tabs: Home | AI Assistant | Bookings | Profile
 *   - NO text labels
 *   - Active item: yellow circular glow (#FFC21A with 0.65 opacity glow)
 *   - Inactive icon: #EDEDED
 *   - Active icon: #0B0B0B on yellow circle
 */

import React, { useEffect, useRef } from 'react';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet, View, Pressable, Dimensions, Animated, Keyboard } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radii, shadows } from '../../theme';

const { width } = Dimensions.get('window');
const TAB_BAR_MARGIN = 20;
const TAB_BAR_WIDTH = width - TAB_BAR_MARGIN * 2;

function CustomTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets();
  const activeIndex = state.index;
  // Filter out hidden tabs (like new-request) for width calculation
  const visibleRoutes = state.routes.filter((r: any) => r.name !== 'new-request');
  const tabWidth = TAB_BAR_WIDTH / visibleRoutes.length;
  
  const translateX = useRef(new Animated.Value(activeIndex * tabWidth)).current;

  // Hide tab bar when keyboard is open (prevents overlap with chat input)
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

  useEffect(() => {
    // Find visual index of the active route
    const visualIndex = visibleRoutes.findIndex((r: any) => r.key === state.routes[activeIndex].key);
    if (visualIndex !== -1) {
      Animated.spring(translateX, {
        toValue: visualIndex * tabWidth,
        useNativeDriver: true,
        bounciness: 12,
        speed: 12,
      }).start();
    }
  }, [activeIndex, visibleRoutes]);

  const animatedIndicatorStyle = {
    transform: [{ translateX }],
  };

  // Don't render tab bar when keyboard is open
  if (keyboardOpen) return null;

  return (
    <View style={[styles.tabBarContainer, { bottom: Platform.OS === 'ios' ? Math.max(insets.bottom, 16) : 16 }]}>
      {/* Animated Cutout & Yellow Circle */}
      <Animated.View style={[styles.activeIndicatorContainer, { width: tabWidth }, animatedIndicatorStyle]}>
        <View style={styles.cutoutWrapper}>
          <View style={styles.activeCircle} />
        </View>
      </Animated.View>

      {/* Tab Items */}
      {visibleRoutes.map((route: any, index: number) => {
        const { options } = descriptors[route.key];
        const isFocused = state.routes[activeIndex].key === route.key;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        let iconName = '';
        let family = 'Ionicons';
        
        if (route.name === 'home') iconName = isFocused ? 'home' : 'home-outline';
        if (route.name === 'services') iconName = isFocused ? 'grid' : 'grid-outline';
        if (route.name === 'chat') {
          iconName = isFocused ? 'robot' : 'robot-outline';
          family = 'MaterialCommunityIcons';
        }
        if (route.name === 'bookings') iconName = isFocused ? 'calendar' : 'calendar-outline';
        if (route.name === 'profile') iconName = isFocused ? 'person' : 'person-outline';

        const IconComponent = family === 'MaterialCommunityIcons' ? MaterialCommunityIcons : Ionicons;

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            style={styles.tabItem}
          >
            <View style={[
              styles.iconContainer,
              isFocused && styles.iconContainerFocused
            ]}>
              <IconComponent
                name={iconName as any}
                size={24}
                color={isFocused ? '#0B0B0B' : '#A1A1AA'}
              />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  // No auth gate here — guests can browse Home & Services freely.
  // Auth is required at the screen level (Bookings, Profile, Chat).

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ 
        headerShown: false,
        animation: 'shift', // Smooth slide/fade transition between pages
      }}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="services" />
      <Tabs.Screen name="chat" />
      <Tabs.Screen name="bookings" />
      <Tabs.Screen name="profile" />
      <Tabs.Screen name="new-request" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    left: TAB_BAR_MARGIN,
    right: TAB_BAR_MARGIN,
    height: 64,
    backgroundColor: '#18181B', // Charcoal background
    borderRadius: 32,
    flexDirection: 'row',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    borderWidth: 1,
    borderColor: '#27272A',
  },
  tabItem: {
    flex: 1,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2, // Above the active indicator
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
  },
  iconContainerFocused: {
    // Math: icon default center is 32. Cutout center is 16. Shift exactly -16 to perfectly center inside the yellow circle!
    transform: [{ translateY: -16 }],
  },
  activeIndicatorContainer: {
    position: 'absolute',
    height: 64,
    top: 0,
    alignItems: 'center',
    justifyContent: 'flex-start',
    zIndex: 1, 
  },
  cutoutWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    // Hollow cutout effect background color
    backgroundColor: colors.background, 
    marginTop: -16, // Sits lower into the bar (shifted downward)
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.tabActive, // Yellow glow circle
    shadowColor: '#FFC21A',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 12,
    elevation: 8,
  },
});
