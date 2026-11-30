import React, { useState } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';
import Text from './Text';

/**
 * Input — campo de texto coherente con el tema. iconLeft/iconRight admiten lucide.
 */
const Input = ({
  label,
  error,
  hint,
  iconLeft,
  iconRight,
  multiline = false,
  numberOfLines,
  style,
  containerStyle,
  ...rest
}) => {
  const { colors, radii, spacing } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={[{ width: '100%' }, containerStyle]}>
      {label ? (
        <Text variant="small" tone="muted" style={{ marginBottom: 6 }}>{label}</Text>
      ) : null}
      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: error ? colors.danger : focused ? colors.brand : 'transparent',
            borderRadius: radii.md,
            paddingHorizontal: spacing.md,
            minHeight: multiline ? 88 : 46,
            paddingVertical: multiline ? spacing.sm : 0,
            alignItems: multiline ? 'flex-start' : 'center',
          },
        ]}
      >
        {iconLeft ? (
          <View style={{ marginRight: 8 }}>
            {React.cloneElement(iconLeft, { size: 18, color: colors.textMuted })}
          </View>
        ) : null}
        <TextInput
          {...rest}
          multiline={multiline}
          numberOfLines={numberOfLines}
          onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
          placeholderTextColor={colors.textMuted}
          style={[
            {
              flex: 1,
              color: colors.text,
              fontFamily: 'Inter_500Medium',
              fontSize: 15,
              paddingTop: multiline ? 4 : 0,
            },
            style,
          ]}
        />
        {iconRight ? (
          <View style={{ marginLeft: 8 }}>
            {React.cloneElement(iconRight, { size: 18, color: colors.textMuted })}
          </View>
        ) : null}
      </View>
      {error ? (
        <Text variant="caption" tone="danger" style={{ marginTop: 6 }}>{error}</Text>
      ) : hint ? (
        <Text variant="caption" tone="muted" style={{ marginTop: 6 }}>{hint}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  field: { flexDirection: 'row', borderWidth: 1.5 },
});

export default Input;
