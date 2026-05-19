/**
 * LocationPickerModal — Two-option location picker
 *
 * Option 1: "Use Current Location" → GPS via expo-location
 * Option 2: "Select on Map" → opens Google Maps in a WebView with
 *           Places Autocomplete search + tap-to-select marker
 *
 * Works in Expo Go (no native map modules needed).
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ActivityIndicator,
  Alert,
  Platform,
  Dimensions,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import Constants from 'expo-constants';
import { colors, shadows, spacing } from '../../theme';

const { width, height } = Dimensions.get('window');

// Google Maps JS API key from env
const MAPS_KEY =
  Constants.expoConfig?.extra?.EXPO_PUBLIC_GOOGLE_MAPS_KEY ||
  process.env.EXPO_PUBLIC_GOOGLE_MAPS_KEY ||
  '';

// Default center: Lahore, Pakistan
const DEFAULT_LAT = 31.5204;
const DEFAULT_LNG = 74.3587;

interface LocationPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (location: {
    latitude: number;
    longitude: number;
    area: string;
    city: string;
  }) => void;
  initialLatitude?: number;
  initialLongitude?: number;
  initialArea?: string;
}

export default function LocationPickerModal({
  visible,
  onClose,
  onSave,
  initialLatitude,
  initialLongitude,
  initialArea,
}: LocationPickerModalProps) {
  const [showMap, setShowMap] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{
    latitude: number;
    longitude: number;
    area: string;
    city: string;
  } | null>(null);

  // Reset when modal opens
  useEffect(() => {
    if (visible) {
      setShowMap(false);
      setSelectedLocation(null);
    }
  }, [visible]);

  // ── Option 1: Use current GPS location ──
  const handleCurrentLocation = useCallback(async () => {
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Location permission is needed to detect your current location.');
        setIsLocating(false);
        return;
      }

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      // Reverse geocode to get area name
      let area = 'Current Location';
      let city = '';
      try {
        const results = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
        if (results.length > 0) {
          const p = results[0];
          area = p.subregion || p.district || p.name || p.street || 'Current Location';
          city = p.city || p.region || '';
        }
      } catch (e) {
        console.warn('Reverse geocode failed:', e);
      }

      // Save immediately
      onSave({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        area,
        city,
      });
    } catch (e) {
      Alert.alert('Error', 'Could not get your location. Please try selecting on map.');
    } finally {
      setIsLocating(false);
    }
  }, [onSave]);

  // ── Handle message from WebView (map selection) ──
  const handleWebViewMessage = useCallback(
    (event: any) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        if (data.type === 'locationSelected') {
          onSave({
            latitude: data.lat,
            longitude: data.lng,
            area: data.area || 'Selected Location',
            city: data.city || '',
          });
        }
      } catch (e) {
        console.warn('WebView message parse error:', e);
      }
    },
    [onSave]
  );

  // ── Google Maps HTML with Places Autocomplete ──
  const mapHTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; }
    #map { width: 100%; height: 100vh; }
    #searchBox {
      position: absolute;
      top: 12px;
      left: 12px;
      right: 60px;
      z-index: 10;
    }
    #searchInput {
      width: 100%;
      padding: 14px 16px;
      font-size: 15px;
      font-weight: 500;
      border: none;
      border-radius: 12px;
      background: #FFFFFF;
      box-shadow: 0 4px 20px rgba(0,0,0,0.12);
      outline: none;
      color: #1A1A1A;
    }
    #searchInput::placeholder { color: #A0A0A0; }
    #confirmBtn {
      position: absolute;
      bottom: 28px;
      left: 16px;
      right: 16px;
      z-index: 10;
      padding: 16px;
      border: none;
      border-radius: 16px;
      background: #1C1C1E;
      color: #FFFFFF;
      font-size: 16px;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 0 8px 24px rgba(0,0,0,0.2);
      display: none;
      text-align: center;
    }
    #confirmBtn.show { display: block; }
    #locationInfo {
      position: absolute;
      bottom: 88px;
      left: 16px;
      right: 16px;
      z-index: 10;
      background: #FFFFFF;
      border-radius: 16px;
      padding: 16px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.12);
      display: none;
    }
    #locationInfo.show { display: block; }
    #locationInfo .name { font-size: 16px; font-weight: 700; color: #1A1A1A; margin-bottom: 4px; }
    #locationInfo .address { font-size: 13px; color: #666; line-height: 1.4; }
    .pac-container { border-radius: 12px !important; margin-top: 4px !important; border: none !important; box-shadow: 0 4px 20px rgba(0,0,0,0.12) !important; }
    .pac-item { padding: 10px 16px !important; font-size: 14px !important; }
  </style>
</head>
<body>
  <div id="searchBox">
    <input id="searchInput" type="text" placeholder="Search for a place..." />
  </div>
  <div id="map"></div>
  <div id="locationInfo">
    <div class="name" id="placeName">-</div>
    <div class="address" id="placeAddress">-</div>
  </div>
  <button id="confirmBtn" onclick="confirmLocation()">✓ Confirm Location</button>

  <script>
    let map, marker, geocoder;
    let selectedLat = null, selectedLng = null;
    let selectedArea = '', selectedCity = '';

    function initMap() {
      const center = { lat: ${initialLatitude || DEFAULT_LAT}, lng: ${initialLongitude || DEFAULT_LNG} };
      
      map = new google.maps.Map(document.getElementById('map'), {
        center,
        zoom: 14,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        zoomControl: true,
        zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_CENTER },
        styles: [
          { featureType: 'poi', stylers: [{ visibility: 'simplified' }] },
        ],
      });

      geocoder = new google.maps.Geocoder();

      // Places Autocomplete
      const input = document.getElementById('searchInput');
      const autocomplete = new google.maps.places.Autocomplete(input, {
        types: ['geocode', 'establishment'],
      });
      autocomplete.bindTo('bounds', map);

      autocomplete.addListener('place_changed', function() {
        const place = autocomplete.getPlace();
        if (!place.geometry) return;

        map.setCenter(place.geometry.location);
        map.setZoom(16);
        placeMarker(place.geometry.location);
        
        selectedArea = place.name || '';
        selectedCity = '';
        if (place.address_components) {
          for (const c of place.address_components) {
            if (c.types.includes('locality')) selectedCity = c.long_name;
            if (c.types.includes('sublocality_level_1') && !selectedArea) selectedArea = c.long_name;
          }
        }

        document.getElementById('placeName').textContent = selectedArea || place.formatted_address || 'Selected';
        document.getElementById('placeAddress').textContent = place.formatted_address || '';
        document.getElementById('locationInfo').className = 'show';
        document.getElementById('confirmBtn').className = 'show';
      });

      // Tap on map to place marker
      map.addListener('click', function(e) {
        placeMarker(e.latLng);
        reverseGeocode(e.latLng);
      });

      // If initial location exists, show marker
      ${initialLatitude ? `
        placeMarker(new google.maps.LatLng(${initialLatitude}, ${initialLongitude}));
        reverseGeocode(new google.maps.LatLng(${initialLatitude}, ${initialLongitude}));
      ` : ''}
    }

    function placeMarker(location) {
      if (marker) marker.setMap(null);
      marker = new google.maps.Marker({
        position: location,
        map: map,
        animation: google.maps.Animation.DROP,
        icon: {
          url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="50" viewBox="0 0 40 50"><path d="M20 0C9 0 0 9 0 20c0 15 20 30 20 30s20-15 20-30C40 9 31 0 20 0z" fill="%23FFC21A" stroke="%231C1C1E" stroke-width="2"/><circle cx="20" cy="18" r="7" fill="%231C1C1E"/></svg>'),
          scaledSize: new google.maps.Size(36, 45),
          anchor: new google.maps.Point(18, 45),
        },
      });
      selectedLat = location.lat();
      selectedLng = location.lng();
    }

    function reverseGeocode(latlng) {
      geocoder.geocode({ location: latlng }, function(results, status) {
        if (status === 'OK' && results[0]) {
          const r = results[0];
          selectedArea = '';
          selectedCity = '';
          for (const c of r.address_components) {
            if (c.types.includes('sublocality_level_1') || c.types.includes('neighborhood')) selectedArea = c.long_name;
            if (c.types.includes('locality')) selectedCity = c.long_name;
            if (!selectedArea && c.types.includes('sublocality')) selectedArea = c.long_name;
            if (!selectedArea && c.types.includes('administrative_area_level_2')) selectedArea = c.long_name;
          }
          if (!selectedArea) selectedArea = selectedCity || r.formatted_address.split(',')[0];

          document.getElementById('placeName').textContent = selectedArea;
          document.getElementById('placeAddress').textContent = r.formatted_address;
          document.getElementById('locationInfo').className = 'show';
          document.getElementById('confirmBtn').className = 'show';
        }
      });
    }

    function confirmLocation() {
      if (selectedLat === null) return;
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'locationSelected',
        lat: selectedLat,
        lng: selectedLng,
        area: selectedArea,
        city: selectedCity,
      }));
    }
  </script>
  <script src="https://maps.googleapis.com/maps/api/js?key=${MAPS_KEY}&libraries=places&callback=initMap" async defer></script>
</body>
</html>
  `;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={s.container}>
        {showMap ? (
          /* ═══ MAP VIEW (WebView Google Maps) ═══ */
          <>
            <View style={s.mapHeader}>
              <Pressable style={s.backBtn} onPress={() => setShowMap(false)}>
                <Feather name="arrow-left" size={20} color={colors.textPrimary} />
              </Pressable>
              <Text style={s.headerTitle}>Select on Map</Text>
              <View style={{ width: 38 }} />
            </View>
            <WebView
              style={s.webView}
              source={{ html: mapHTML }}
              onMessage={handleWebViewMessage}
              javaScriptEnabled
              domStorageEnabled
              geolocationEnabled
              originWhitelist={['*']}
              scrollEnabled={false}
            />
          </>
        ) : (
          /* ═══ OPTIONS VIEW ═══ */
          <>
            <View style={s.header}>
              <Pressable style={s.backBtn} onPress={onClose}>
                <Feather name="arrow-left" size={20} color={colors.textPrimary} />
              </Pressable>
              <Text style={s.headerTitle}>Select Location</Text>
              <View style={{ width: 38 }} />
            </View>

            <View style={s.optionsBody}>
              {/* Current location card */}
              {selectedLocation && (
                <View style={[s.selectedCard, shadows.sm]}>
                  <View style={s.selectedIcon}>
                    <Feather name="check-circle" size={20} color="#FFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.selectedName}>{selectedLocation.area}</Text>
                    {selectedLocation.city ? (
                      <Text style={s.selectedCity}>{selectedLocation.city}</Text>
                    ) : null}
                  </View>
                </View>
              )}

              <Text style={s.optionsLabel}>How would you like to set your location?</Text>

              {/* Option 1: Current Location */}
              <Pressable
                style={[s.optionCard, shadows.sm]}
                onPress={handleCurrentLocation}
                disabled={isLocating}
              >
                <View style={[s.optionIconWrap, { backgroundColor: '#E8F5E9' }]}>
                  {isLocating ? (
                    <ActivityIndicator size="small" color="#4CAF50" />
                  ) : (
                    <Feather name="crosshair" size={24} color="#4CAF50" />
                  )}
                </View>
                <View style={s.optionTextWrap}>
                  <Text style={s.optionTitle}>
                    {isLocating ? 'Detecting...' : 'Use Current Location'}
                  </Text>
                  <Text style={s.optionSub}>
                    Automatically detect your location via GPS
                  </Text>
                </View>
                <Feather name="chevron-right" size={20} color={colors.textTertiary} />
              </Pressable>

              {/* Option 2: Select on Map */}
              <Pressable
                style={[s.optionCard, shadows.sm]}
                onPress={() => setShowMap(true)}
              >
                <View style={[s.optionIconWrap, { backgroundColor: colors.accentLight }]}>
                  <Feather name="map" size={24} color={colors.accent} />
                </View>
                <View style={s.optionTextWrap}>
                  <Text style={s.optionTitle}>Select on Map</Text>
                  <Text style={s.optionSub}>
                    Search or tap on Google Maps to pick location
                  </Text>
                </View>
                <Feather name="chevron-right" size={20} color={colors.textTertiary} />
              </Pressable>

              {/* Illustration */}
              <View style={s.illustrationWrap}>
                <View style={s.illustrationCircle}>
                  <Feather name="map-pin" size={40} color={colors.accent} />
                </View>
                <Text style={s.illustrationText}>
                  Your location helps us find the best service providers near you
                </Text>
              </View>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: Platform.OS === 'ios' ? 56 : 16,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  mapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: Platform.OS === 'ios' ? 56 : 16,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    zIndex: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },

  // Options view
  optionsBody: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: 28,
  },
  optionsLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 18,
    textAlign: 'center',
  },

  // Option cards
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 16,
  },
  optionIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextWrap: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 3,
  },
  optionSub: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
    lineHeight: 18,
  },

  // Selected card
  selectedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1.5,
    borderColor: colors.accent,
    gap: 14,
  },
  selectedIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  selectedCity: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
    marginTop: 1,
  },

  // Illustration
  illustrationWrap: {
    alignItems: 'center',
    marginTop: 40,
    paddingHorizontal: 24,
  },
  illustrationCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    borderWidth: 2,
    borderColor: colors.accent + '30',
  },
  illustrationText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 21,
  },

  // WebView map
  webView: {
    flex: 1,
  },
});
