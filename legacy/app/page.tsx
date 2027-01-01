"use client";

import { Component, useSyncExternalStore, type ReactNode } from "react";
import { DeskHub } from "@/components/DeskHub";

function useClientReady() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export default function Home() {
  const ready = useClientReady();
  if (!ready) return <div className="fixed inset-0 bg-black" />;
  return (
    <DeskBoundary>
      <DeskHub />
    </DeskBoundary>
  );
}

class DeskBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="fixed inset-0 grid place-items-center bg-black px-8 text-center text-white">
          <div>
            <p className="text-lg">The desk hit a snag.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-full border border-white/20 px-4 py-2"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
