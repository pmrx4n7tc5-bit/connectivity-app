import { Component, ReactNode } from "react";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

class MapErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center pb-20">
          <MapPin className="w-12 h-12 text-muted-foreground" />
          <h2 className="text-lg font-semibold text-foreground">Map could not be loaded.</h2>
          <p className="text-sm text-muted-foreground">Something went wrong while loading the map.</p>
          <Button variant="outline" onClick={() => this.setState({ hasError: false })}>
            Try again
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default MapErrorBoundary;
