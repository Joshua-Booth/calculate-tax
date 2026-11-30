import { CalculatorToday } from "@/components/calculator";

// Worked out once when the static site is built
const BUILT = new Date();

export default function Home() {
  return (
    <CalculatorToday year={BUILT.getFullYear()} builtOn={BUILT.toISOString()} />
  );
}
