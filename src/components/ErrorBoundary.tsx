import React, { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCcw, Home } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-[#0a0f1c] p-6 text-center">
          <div className="w-20 h-20 bg-destructive/10 text-destructive rounded-3xl flex items-center justify-center mb-6 animate-bounce">
            <AlertTriangle size={40} />
          </div>
          <h1 className="text-3xl font-black tracking-tight mb-3 text-slate-900 dark:text-white">Something went wrong</h1>
          <p className="text-slate-600 dark:text-slate-400 max-w-md mb-8 text-lg font-medium leading-relaxed">
            The application encountered an unexpected error. Don't worry, your data is safe.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 w-full max-w-sm">
            <Button 
              className="flex-1 h-12 rounded-xl font-bold gap-2 shadow-lg shadow-primary/20"
              onClick={() => window.location.reload()}
            >
              <RefreshCcw size={18} />
              Reload Page
            </Button>
            <Button 
              variant="outline" 
              className="flex-1 h-12 rounded-xl font-bold gap-2 border-2"
              onClick={() => window.location.href = "/"}
            >
              <Home size={18} />
              Go to Home
            </Button>
          </div>
          {process.env.NODE_ENV === "development" && (
            <div className="mt-12 p-6 rounded-2xl bg-muted/30 border border-border/50 text-left w-full max-w-2xl overflow-auto group">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3 opacity-50">Stack Trace</p>
              <pre className="text-sm font-mono text-destructive/80 whitespace-pre-wrap leading-relaxed">
                {this.state.error?.toString()}
              </pre>
            </div>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}
