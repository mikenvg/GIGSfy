import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { AlertTriangle, RotateCcw } from 'lucide-react-native';

/**
 * Error Boundary global. Captura errores de renderizado en el árbol de React
 * y muestra una pantalla amable en lugar de una pantalla en blanco/crash.
 *
 * Uso: envolver el árbol de la app (ver App.js).
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // Punto de enganche para reportar a un servicio externo (Sentry, etc.)
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.error('ErrorBoundary capturó un error:', error, info?.componentStack);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <View style={styles.container}>
        <View style={styles.iconCircle}>
          <AlertTriangle size={40} color="#ef4444" />
        </View>
        <Text style={styles.title}>Algo salió mal</Text>
        <Text style={styles.subtitle}>
          Ha ocurrido un error inesperado. Puedes intentar continuar; si el problema persiste,
          reinicia la aplicación.
        </Text>
        {__DEV__ && this.state.error ? (
          <Text style={styles.debug} numberOfLines={4}>
            {String(this.state.error?.message || this.state.error)}
          </Text>
        ) : null}
        <TouchableOpacity style={styles.button} onPress={this.handleReset} activeOpacity={0.85}>
          <RotateCcw size={18} color="#fff" />
          <Text style={styles.buttonText}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: '#0b0b12',
  },
  iconCircle: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: 'rgba(239,68,68,0.12)',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 22,
    color: '#fff',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  debug: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#f87171',
    backgroundColor: 'rgba(239,68,68,0.08)',
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
    alignSelf: 'stretch',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#285A48',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  buttonText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#fff',
  },
});

export default ErrorBoundary;
