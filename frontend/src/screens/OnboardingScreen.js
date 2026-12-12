import React, { useRef, useState } from 'react';
import {
  View, Dimensions, FlatList, TouchableOpacity, Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Compass, Send, Star, ArrowRight } from 'lucide-react-native';
import { Screen, Text, Button } from '../components/ui';
import { useTheme } from '../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const ONBOARDING_KEY = '@gigsfy/onboarding_completed';

const SLIDES = [
  {
    key: 'discover',
    Icon: Compass,
    title: 'Descubre eventos a tu medida',
    description: 'Filtra por género, ciudad, fecha o caché y encuentra los conciertos perfectos para ti.',
  },
  {
    key: 'apply',
    Icon: Send,
    title: 'Postúlate y conecta',
    description: 'Envía tu propuesta a los promotores y chatea directamente cuando seas seleccionado.',
  },
  {
    key: 'grow',
    Icon: Star,
    title: 'Crece con valoraciones',
    description: 'Recibe valoraciones tras cada actuación y construye una reputación que abre puertas.',
  },
];

const OnboardingScreen = ({ onFinish }) => {
  const { colors, spacing } = useTheme();
  const listRef = useRef(null);
  const [index, setIndex] = useState(0);

  const complete = async () => {
    // No marcamos onboarding_completed global para permitir onboarding por usuario nuevo
    onFinish?.();
  };

  const goNext = () => {
    if (index < SLIDES.length - 1) {
      const next = index + 1;
      listRef.current?.scrollToIndex({ index: next, animated: true });
      setIndex(next);
    } else {
      complete();
    }
  };

  const onScrollEnd = (e) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    if (i !== index) setIndex(i);
  };

  const renderSlide = ({ item }) => {
    const Icon = item.Icon;
    return (
      <View style={{ width: SCREEN_WIDTH, flex: 1, paddingHorizontal: spacing['2xl'], alignItems: 'center', justifyContent: 'center' }}>
        <View style={{
          width: 140, height: 140, borderRadius: 70,
          backgroundColor: colors.brandSoft,
          alignItems: 'center', justifyContent: 'center',
          marginBottom: spacing['2xl'],
        }}>
          <Icon size={60} color={colors.brand} strokeWidth={1.75} />
        </View>
        <Text variant="h1" style={{ textAlign: 'center', marginBottom: spacing.md, paddingHorizontal: spacing.sm }}>
          {item.title}
        </Text>
        <Text variant="body" tone="muted" style={{ textAlign: 'center', paddingHorizontal: spacing.sm, lineHeight: 22 }}>
          {item.description}
        </Text>
      </View>
    );
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing['2xl'], paddingTop: spacing.md, paddingBottom: spacing.sm }}>
        <Image
          source={require('../../assets/images/logo.png')}
          style={{ width: 36, height: 36 }}
          resizeMode="contain"
        />
        <TouchableOpacity onPress={complete} hitSlop={12}>
          <Text variant="small" tone="muted" style={{ fontFamily: 'Inter_700Bold' }}>Omitir</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(s) => s.key}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        style={{ flex: 1 }}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: spacing.xl }}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={{
              height: 8,
              width: i === index ? 24 : 8,
              borderRadius: 4,
              backgroundColor: i === index ? colors.brand : colors.border,
            }}
          />
        ))}
      </View>

      <View style={{ paddingHorizontal: spacing['2xl'], paddingBottom: spacing['2xl'] }}>
        <Button
          variant="primary"
          fullWidth
          iconRight={<ArrowRight />}
          onPress={goNext}
        >
          {index === SLIDES.length - 1 ? 'Empezar' : 'Siguiente'}
        </Button>
      </View>
    </Screen>
  );
};

export default OnboardingScreen;
