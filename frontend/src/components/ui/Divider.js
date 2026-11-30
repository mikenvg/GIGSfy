import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme';

const Divider = ({ vertical = false, style, inset = 0 }) => {
  const { colors } = useTheme();
  return (
    <View
      style={[
        vertical
          ? { width: 1, alignSelf: 'stretch', marginHorizontal: inset, backgroundColor: colors.divider }
          : { height: 1, alignSelf: 'stretch', marginVertical: inset, backgroundColor: colors.divider },
        style,
      ]}
    />
  );
};

export default Divider;
