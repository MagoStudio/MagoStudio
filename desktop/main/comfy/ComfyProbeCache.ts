export class ComfyProbeCache<ProbeResult> {
  private cachedResults = new Map<string, ProbeResult>();
  private probesInFlight = new Map<string, Promise<ProbeResult>>();
  private invalidationCount = 0;

  constructor(
    private readonly isResultVerified: (result: ProbeResult) => boolean = () =>
      true
  ) {}

  read(probeKey: string, probe: () => Promise<ProbeResult>) {
    const cachedResult = this.cachedResults.get(probeKey);
    if (cachedResult !== undefined) return Promise.resolve(cachedResult);
    return this.probe(probeKey, probe);
  }

  readFresh(probeKey: string, probe: () => Promise<ProbeResult>) {
    this.invalidate();
    return this.probe(probeKey, probe);
  }

  invalidate() {
    this.invalidationCount += 1;
    this.cachedResults.clear();
    this.probesInFlight.clear();
  }

  private probe(probeKey: string, probe: () => Promise<ProbeResult>) {
    const probeInFlight = this.probesInFlight.get(probeKey);
    if (probeInFlight) return probeInFlight;
    const invalidationCountAtStart = this.invalidationCount;
    const pendingProbe = probe()
      .then((result) => {
        const wasInvalidatedWhileProbing =
          this.invalidationCount !== invalidationCountAtStart;
        if (!wasInvalidatedWhileProbing && this.isResultVerified(result))
          this.cachedResults.set(probeKey, result);
        return result;
      })
      .finally(() => {
        if (this.probesInFlight.get(probeKey) === pendingProbe)
          this.probesInFlight.delete(probeKey);
      });
    this.probesInFlight.set(probeKey, pendingProbe);
    return pendingProbe;
  }
}
