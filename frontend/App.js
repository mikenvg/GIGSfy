import React, { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, ActivityIndicator, Image, LogBox, Pressable } from 'react-native';

LogBox.ignoreLogs([
  'expo-notifications:',
  '`expo-notifications` functionality is not fully supported in Expo Go',
]);
import { NavigationContainer, createNavigationContainerRef, DefaultTheme, DarkTheme, getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold,
  Inter_700Bold, Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import { Ionicons } from '@expo/vector-icons';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { FavoritesProvider } from './src/context/FavoritesContext';
import { ThemeProvider, useTheme } from './src/theme';
import ErrorBoundary from './src/components/ErrorBoundary';
import {
  setupPushNotifications, addNotificationListeners, navigateFromNotification,
} from './src/services/notifications';

// Auth
import LoginScreen from './src/screens/LoginScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
import ResetPasswordScreen from './src/screens/ResetPasswordScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import OnboardingScreen, { ONBOARDING_KEY } from './src/screens/OnboardingScreen';

// Pantallas
import FeedScreen from './src/screens/FeedScreen';
import DiscoverScreen from './src/screens/DiscoverScreen';
import EventDetailScreen from './src/screens/EventDetailScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ArtistProfileScreen from './src/screens/ArtistProfileScreen';
import PromoterProfileScreen from './src/screens/PromoterProfileScreen';
import CreateEventScreen from './src/screens/CreateEventScreen';
import InboxScreen from './src/screens/InboxScreen';
import ChatScreen from './src/screens/ChatScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import PendingReviewsScreen from './src/screens/PendingReviewsScreen';
import FavoritesScreen from './src/screens/FavoritesScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import CommentsScreen from './src/screens/CommentsScreen';
import BadgesScreen from './src/screens/BadgesScreen';
import SearchEventsScreen from './src/screens/SearchEventsScreen';
import SearchArtistsScreen from './src/screens/SearchArtistsScreen';
import ApplicationsScreen from './src/screens/ApplicationsScreen';
import SavedPostsScreen from './src/screens/SavedPostsScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Stack común con todas las pantallas que se abren desde cualquier tab
const sharedScreens = (
  <>
    <Stack.Screen name="EventDetail" component={EventDetailScreen} />
    <Stack.Screen name="ArtistProfile" component={ArtistProfileScreen} />
    <Stack.Screen name="PromoterProfile" component={PromoterProfileScreen} />
    <Stack.Screen name="CreateEvent" component={CreateEventScreen} />
    <Stack.Screen name="Inbox" component={InboxScreen} />
    <Stack.Screen name="ChatDetail" component={ChatScreen} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} />
    <Stack.Screen name="PendingReviews" component={PendingReviewsScreen} />
    <Stack.Screen name="Favorites" component={FavoritesScreen} />
    <Stack.Screen name="Settings" component={SettingsScreen} />
    <Stack.Screen name="Badges" component={BadgesScreen} />
    <Stack.Screen name="Comments" component={CommentsScreen} options={{ presentation: 'modal' }} />
    <Stack.Screen name="SearchEvents" component={SearchEventsScreen} />
    <Stack.Screen name="SearchArtists" component={SearchArtistsScreen} />
    <Stack.Screen name="Applications" component={ApplicationsScreen} />
    <Stack.Screen name="SavedPosts" component={SavedPostsScreen} />
  </>
);

const FeedStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="FeedHome" component={FeedScreen} />
    {sharedScreens}
  </Stack.Navigator>
);

const DiscoverStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="DiscoverHome" component={DiscoverScreen} />
    {sharedScreens}
  </Stack.Navigator>
);

const ProfileStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="ProfileMain" component={ProfileScreen} />
    {sharedScreens}
  </Stack.Navigator>
);

const TabIcon = ({ name, focused }) => {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: 46, height: 46, borderRadius: 23,
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: focused ? colors.surface : 'transparent',
      }}
    >
      <Ionicons
        name={focused ? name : `${name}-outline`}
        size={21}
        color={focused ? colors.tabActive : colors.tabInactive}
      />
    </View>
  );
};

const TAB_ROOTS = ['FeedHome', 'DiscoverHome', 'ProfileMain'];
const TAB_ICONS = { FeedTab: 'home', DiscoverTab: 'compass', ProfileTab: 'person' };

// Barra flotante superpuesta al contenido; solo visible en la pantalla raíz de cada pestaña.
const FloatingTabBar = ({ state, navigation }) => {
  const { colors, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const nested = getFocusedRouteNameFromRoute(state.routes[state.index]);
  if (nested && !TAB_ROOTS.includes(nested)) return null;

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom - 6, 14), alignItems: 'center' }}
    >
      <View
        style={[
          { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 8, borderRadius: 34, backgroundColor: colors.tabBarBg },
          shadows.lg,
        ]}
      >
        {state.routes.map((route, i) => {
          const isFocused = state.index === i;
          const onPress = () => {
            const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!isFocused && !e.defaultPrevented) navigation.navigate(route.name);
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
            >
              <TabIcon name={TAB_ICONS[route.name]} focused={isFocused} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const Tabs = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen
        name="FeedTab" component={FeedStack}
        options={{
          tabBarLabel: 'Feed',
          tabBarIcon: ({ focused }) => <TabIcon name="home" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="DiscoverTab" component={DiscoverStack}
        options={{
          tabBarLabel: 'Descubrir',
          tabBarIcon: ({ focused }) => <TabIcon name="compass" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="ProfileTab" component={ProfileStack}
        options={{
          tabBarLabel: 'Perfil',
          tabBarIcon: ({ focused }) => <TabIcon name="person" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
};

const SplashScreen = () => {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
      <Image
        source={require('./assets/images/logo.png')}
        style={{ width: 96, height: 96, marginBottom: 20 }}
        resizeMode="contain"
      />
      <ActivityIndicator size="small" color={colors.brand} />
    </View>
  );
};

const navigationRef = createNavigationContainerRef();

const AppContent = () => {
  const { user, loading, needsOnboarding, setNeedsOnboarding } = useAuth();
  const { isDark, colors } = useTheme();
  const setupDoneRef = useRef(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Sincroniza flag del contexto al estado local
  useEffect(() => {
    setShowOnboarding(needsOnboarding === true);
  }, [needsOnboarding]);

  const clearOnboarding = () => {
    setNeedsOnboarding(false);
    setShowOnboarding(false);
  };

  useEffect(() => {
    if (!user || setupDoneRef.current) return;
    setupDoneRef.current = true;
    setupPushNotifications().catch(() => {});
    const cleanup = addNotificationListeners({
      onResponse: (response) => {
        const data = response?.notification?.request?.content?.data || {};
        if (navigationRef.isReady()) navigateFromNotification(data, navigationRef);
      },
    });
    return () => cleanup && cleanup();
  }, [user?.id]);

  useEffect(() => { if (!user) setupDoneRef.current = false; }, [user]);

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.bg,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      primary: colors.brand,
      notification: colors.danger,
    },
  };

  if (loading) return <SplashScreen />;

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme} navigationInChildEnabled>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {showOnboarding && !user ? (
        <OnboardingScreen onFinish={clearOnboarding} />
      ) : showOnboarding && user ? (
        <OnboardingScreen onFinish={clearOnboarding} />
      ) : !user ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
        </Stack.Navigator>
      ) : (
        <Tabs />
      )}
    </NavigationContainer>
  );
};

const FontGate = ({ children }) => {
  const [loaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });
  if (!loaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="small" color="#285A48" />
      </View>
    );
  }
  return children;
};

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <FontGate>
            <AuthProvider>
              <FavoritesProvider>
                <AppContent />
              </FavoritesProvider>
            </AuthProvider>
          </FontGate>
        </ThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
