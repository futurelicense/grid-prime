import { Landing } from "@/components/landing";

// Static on purpose: reading cookies here would run a function for every visit, mostly bots.
export default function Page() {
  return <Landing />;
}
