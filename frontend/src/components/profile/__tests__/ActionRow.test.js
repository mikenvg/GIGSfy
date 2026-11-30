import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Heart } from 'lucide-react-native';
import ActionRow from '../ActionRow';

const themeColors = {
  surface: '#fff', surfaceAlt: '#f3f4f6', text: '#111', textMuted: '#666',
  brand: '#285A48', brandSoft: '#eaf6f0', border: '#e5e7eb',
  danger: '#ef4444', dangerSoft: '#fef2f2', warning: '#f59e0b', warningSoft: '#fffbeb',
};
const themeSpacing = { sm: 8, md: 12, lg: 16 };

describe('ActionRow', () => {
  const setup = (props = {}) =>
    render(
      <ActionRow
        icon={<Heart />}
        title="Siguiendo"
        themeColors={themeColors}
        themeSpacing={themeSpacing}
        {...props}
      />,
    );

  it('muestra el título y el subtítulo', () => {
    const { getByText } = setup({ subtitle: '12 artistas' });
    expect(getByText('Siguiendo')).toBeTruthy();
    expect(getByText('12 artistas')).toBeTruthy();
  });

  it('dispara onPress al pulsar', () => {
    const onPress = jest.fn();
    const { getByText } = setup({ onPress });
    fireEvent.press(getByText('Siguiendo'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('muestra el badge cuando es mayor que cero', () => {
    const { getByText } = setup({ badge: 5 });
    expect(getByText('5')).toBeTruthy();
  });

  it('trunca el badge a 99+ cuando supera 99', () => {
    const { getByText } = setup({ badge: 150 });
    expect(getByText('99+')).toBeTruthy();
  });
});
