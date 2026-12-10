// Throwaway source-availability experiment, not an iOS runtime.
export function evaluate(inputs) {
  const blockers = inputs.filter((input) => input.status !== "available");
  return {
    canCompile: inputs.length > 0 && blockers.length === 0,
    runtimeVerified: false,
    blockers,
  };
}
