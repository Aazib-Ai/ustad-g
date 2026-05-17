/**
 * _shared/ranking.ts — Deterministic provider ranking
 * AGENTS.md Section 10: LLM does NOT decide scores.
 */

const WEIGHTS = {
  RATING: 0.30,
  DISTANCE: 0.25,
  AVAILABILITY: 0.25,
  COMPLETED_JOBS: 0.10,
  VERIFICATION: 0.10,
};

export interface ProviderForRanking {
  id: string;
  businessName: string;
  rating: number;
  completedJobs: number;
  verified: boolean;
  trustScore: number;
  distanceKm: number;
  availableSlotCount: number;
  sameArea: boolean;
}

export interface RankedResult {
  id: string;
  finalScore: number;
  ratingScore: number;
  distanceScore: number;
  availabilityScore: number;
  completedJobsScore: number;
  verificationScore: number;
}

export function rankProviders(providers: ProviderForRanking[]): RankedResult[] {
  return providers
    .map((p) => {
      const ratingScore = (p.rating / 5) * 100;
      const distanceScore = Math.max(0, 100 - p.distanceKm * 10) + (p.sameArea ? 10 : 0);
      const availabilityScore = Math.min(p.availableSlotCount * 25, 100);
      const completedJobsScore = Math.min(p.completedJobs / 5, 100);
      const verificationScore = p.verified ? 100 : 0;

      const finalScore =
        ratingScore * WEIGHTS.RATING +
        distanceScore * WEIGHTS.DISTANCE +
        availabilityScore * WEIGHTS.AVAILABILITY +
        completedJobsScore * WEIGHTS.COMPLETED_JOBS +
        verificationScore * WEIGHTS.VERIFICATION;

      return {
        id: p.id,
        finalScore: Math.round(finalScore * 10) / 10,
        ratingScore: Math.round(ratingScore),
        distanceScore: Math.round(Math.min(distanceScore, 100)),
        availabilityScore: Math.round(availabilityScore),
        completedJobsScore: Math.round(Math.min(completedJobsScore, 100)),
        verificationScore,
      };
    })
    .sort((a, b) => b.finalScore - a.finalScore);
}
