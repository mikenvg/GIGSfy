import React from 'react';
import { render } from '@testing-library/react-native';
import MediaIcon from '../MediaIcon';

describe('MediaIcon', () => {
  it('renderiza sin fallar para cada tipo de media', () => {
    ['photo', 'video', 'audio', 'otro'].forEach((type) => {
      const { toJSON } = render(<MediaIcon type={type} size={20} color="#000" />);
      expect(toJSON()).toBeTruthy();
    });
  });
});
