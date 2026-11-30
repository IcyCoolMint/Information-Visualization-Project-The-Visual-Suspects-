import React from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import App from "./App.jsx";
import { TripProvider } from "./trip.jsx";
import "./App.css";

class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error)
      return <p className="status err">Something broke while drawing this page: {String(this.state.error.message)}. Open the browser console (F12) for details.</p>;
    return this.props.children;
  }
}

createRoot(document.getElementById("root")).render(
  <HashRouter>
    <TripProvider><ErrorBoundary><App /></ErrorBoundary></TripProvider>
  </HashRouter>
);
