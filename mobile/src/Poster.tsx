import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { C } from './theme';
import type { Item } from './api';

export function Card({ item, onPress }: { item: Item; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1 / 3, padding: 6 }}>
      <Image source={{ uri: item.poster }} style={{ aspectRatio: 2 / 3, borderRadius: 10, backgroundColor: C.card }} />
      <Text numberOfLines={2} style={{ color: C.text, fontSize: 12, marginTop: 6, textAlign: 'right' }}>{item.title}</Text>
      {item.malScore ? <View><Text style={{ color: C.accent, fontSize: 11, textAlign: 'right' }}>★ {item.malScore}</Text></View> : null}
    </Pressable>
  );
}
