import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { links, VideoLink } from './api';
import { C } from './theme';

function Video({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, p => { p.play(); });
  return <VideoView player={player} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' }} allowsFullscreen allowsPictureInPicture nativeControls />;
}

export default function Player({ route }: any) {
  const { animeId, ep } = route.params;
  const [list, setList] = useState<VideoLink[] | null>(null);
  const [sel, setSel] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => {
    links(animeId, ep.id).then(l => { setList(l); if (!l.length) setError('مفيش روابط مشاهدة للحلقة دي'); })
      .catch(e => setError('تعذّر تحميل الروابط: ' + e.message));
  }, [animeId, ep.id]);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {list && list[sel] ? <Video key={list[sel].play} uri={list[sel].play} /> : !error ? <ActivityIndicator color={C.accent} style={{ marginTop: 60 }} /> : null}
      {error ? <Text style={{ color: '#f87171', textAlign: 'center', margin: 30 }}>{error}</Text> : null}
      <Text style={{ color: C.text, margin: 14, textAlign: 'right' }}>الحلقة {ep.number}</Text>
      <View style={{ flexDirection: 'row-reverse', gap: 8, paddingHorizontal: 14 }}>
        {(list || []).map((l, i) => (
          <Pressable key={l.play} onPress={() => setSel(i)}
            style={{ backgroundColor: i === sel ? C.accent : C.card, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 }}>
            <Text style={{ color: C.text }}>{l.quality}p</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
