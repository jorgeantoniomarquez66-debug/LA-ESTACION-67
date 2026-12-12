import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
          ? error
          : 'Ocurrió un error inesperado.';
    return {
      hasError: true,
      errorMessage: message || 'Ocurrió un error inesperado.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      let friendlyMessage =
        'No pudimos completar esta operación con la base de datos. Intenta nuevamente o verifica tus permisos.';

      if (this.state.errorMessage.includes('Quota exceeded')) {
        friendlyMessage =
          'Se alcanzó el límite diario gratuito de Firebase Firestore. El cupo se restablece a medianoche (hora del Pacífico).';
      }

      return (
        <div className="min-h-screen bg-[#F7F8F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#132018]/10 rounded-xl p-8">
            <h2 className="text-xl font-semibold text-[#132018] mb-2">
              Algo salió mal en La Estación 67
            </h2>
            <p className="text-sm text-[#4F5D54] leading-relaxed mb-6">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#15803D] text-white text-sm font-medium rounded-lg hover:bg-[#166534] transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              Reintentar
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
