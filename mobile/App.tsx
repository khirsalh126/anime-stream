import React from 'react';
import { I18nManager } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Home from './src/HomeScreen';
import AnimeScreen from './src/AnimeScreen';
import Player from './src/PlayerScreen';
import { C } from './src/theme';

I18nManager.allowRTL(true);
const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer theme={{ ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, primary: C.accent } }}>
        <StatusBar style="light" />
        <Stack.Navigator>
          <Stack.Screen name="Home" component={Home} options={{ title: 'أنمي ستريم', headerShown: false }} />
          <Stack.Screen name="Anime" component={AnimeScreen} options={({ route }: any) => ({ title: route.params.title })} />
          <Stack.Screen name="Player" component={Player} options={{ title: 'مشاهدة' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
