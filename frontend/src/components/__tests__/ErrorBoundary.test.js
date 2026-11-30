import React from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';
import ErrorBoundary from '../ErrorBoundary';

const Boom = () => {
  throw new Error('explota');
};

describe('ErrorBoundary', () => {
  it('renderiza los hijos cuando no hay error', () => {
    const { getByText } = render(
      <ErrorBoundary>
        <Text>Contenido OK</Text>
      </ErrorBoundary>,
    );
    expect(getByText('Contenido OK')).toBeTruthy();
  });

  it('muestra la pantalla de fallback cuando un hijo lanza un error', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { getByText } = render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(getByText('Algo salió mal')).toBeTruthy();
    expect(getByText('Reintentar')).toBeTruthy();
    spy.mockRestore();
  });
});
