import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { Anime, anime } from './api';
import { C } from './theme';

export default function AnimeScreen({ route, navigation }: any) {
  const { id } = route.params;
  const [a, setA] = useState<Anime | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { anime(id).then(setA).catch(e => setError('تعذّر تحميل الأنمي: ' + e.message)); }, [id]);

  if (error) return <Text style={{ color: '#f87171', textAlign: 'center', margin: 30 }}>{error}</Text>;
  if (!a) return <ActivityIndicator color={C.accent} style={{ marginTop: 60 }} />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 14 }}>
      <View style={{ flexDirection: 'row-reverse', gap: 12 }}>
        <Image source={{ uri: a.posterLarge || a.poster }} style={{ width: 120, aspectRatio: 2 / 3, borderRadius: 10, backgroundColor: C.card }} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.text, fontSize: 18, fontWeight: '700', textAlign: 'right' }}>{a.title}</Text>
          <Text style={{ color: C.dim, marginTop: 6, textAlign: 'right' }}>{[a.year, a.state, a.kind].filter(Boolean).join(' • ')}</Text>
          {a.malScore ? <Text style={{ color: C.accent, marginTop: 6, textAlign: 'right' }}>★ {a.malScore}</Text> : null}
          <Text style={{ color: C.dim, marginTop: 6, textAlign: 'right' }}>{a.tags.join('، ')}</Text>
        </View>
      </View>
      <Text style={{ color: C.text, marginTop: 14, lineHeight: 22, textAlign: 'right' }}>{a.plot}</Text>
      <Text style={{ color: C.text, fontWeight: '700', fontSize: 16, marginTop: 18, textAlign: 'right' }}>الحلقات ({a.episodes.length})</Text>
      <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
        {a.episodes.map(ep => (
          <Pressable key={ep.id} onPress={() => navigation.navigate('Player', { animeId: a.id, ep, title: a.title })}
            style={{ backgroundColor: C.card, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 }}>
            <Text style={{ color: C.text }}>{ep.number}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
