import type { Metadata } from "next";
import { Simulation } from "@/components/simulation";

export const metadata: Metadata = {
  title: "Watch a simulation | GRID-PRIME",
  description: "Watch a synthetic grid-planning day unfold: model demand, forecast, compare resource plans, and make a review decision.",
};

export default function SimulationPage() { return <Simulation />; }
