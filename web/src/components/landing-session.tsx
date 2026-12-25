"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { SIGNED_IN_HINT } from "@/lib/session-hint";
import { TourLaunch } from "./tour";

type LandingSession = { entered: boolean; name: string };

const signedOut: LandingSession = { entered: false, name: "" };
const LandingSessionContext = createContext<LandingSession>(signedOut);

/**
 * The homepage is static and always rendered signed out. Visitors who carry the sign-in hint
 * look up their session after load; everyone else makes no request.
 */
export function LandingSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(signedOut);

  useEffect(() => {
    if (!document.cookie.split("; ").includes(`${SIGNED_IN_HINT}=1`)) return;
    const controller = new AbortController();
    fetch("/api/v2/session", { cache: "no-store", signal: controller.signal })
      .then((response) => (response.ok ? response.json() : signedOut))
      .then((data: LandingSession) => setSession(data))
      .catch(() => {}); // Stay signed out here; /login still forwards a live session to the case.
    return () => controller.abort();
  }, []);

  return <LandingSessionContext.Provider value={session}>{children}</LandingSessionContext.Provider>;
}

export function WorkspaceLink({
  className,
  signedOutLabel,
  signedInLabel,
  greet = false,
}: {
  className?: string;
  signedOutLabel: string;
  signedInLabel: string;
  greet?: boolean;
}) {
  const { entered, name } = useContext(LandingSessionContext);
  return (
    <Link href={entered ? "/case" : "/login"} className={className}>
      {entered ? (greet ? `${signedInLabel}, ${name}` : signedInLabel) : signedOutLabel}
    </Link>
  );
}

export function LandingTour({ label, variant }: { label: string; variant?: "quiet" }) {
  const { entered } = useContext(LandingSessionContext);
  return <TourLaunch label={label} variant={variant} entered={entered} />;
}
