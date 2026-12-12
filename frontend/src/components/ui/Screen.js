import React from 'react';
import { View, StyleSheet, StatusBar, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../theme';

/**
 * Wrapper estándar de pantalla — gestiona safe-area, fondo y status bar.
 * - edges: lados a aplicar safe area (default: ['top','left','right'])
 * - keyboardAvoiding: envuelve en KeyboardAvoidingView si true
 */
const Screen = ({
  children,
  style,
  edges = ['top', 'left', 'right'],
  keyboardAvoiding = false,
  bg,
  translucentTop = false,
}) => {
  const { colors, isDark } = useTheme();
  const backgroundColor = bg || colors.bg;

  const Wrapper = keyboardAvoiding ? KeyboardAvoidingView : View;
  const wrapperProps = keyboardAvoiding
    ? { behavior: Platform.OS === 'ios' ? 'padding' : 'height', style: { flex: 1 }, keyboardVerticalOffset: 0 }
    : { style: { flex: 1 } };

  return (
    <View style={[styles.root, { backgroundColor }]}>
      {!bg && colors.bgGradient ? (
        <LinearGradient
          pointerEvents="none"
          colors={colors.bgGradient}
          locations={[0, 0.3, 0.6]}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <SafeAreaView edges={translucentTop ? edges.filter((e) => e !== 'top') : edges} style={[styles.root, style, { backgroundColor: 'transparent' }]}>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={bg || colors.bgGradient?.[0] || backgroundColor}
          translucent={false}
        />
        <Wrapper {...wrapperProps}>{children}</Wrapper>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({ root: { flex: 1 } });

export default Screen;
