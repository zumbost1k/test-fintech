export type DependencyHealth = 'disabled' | 'down' | 'up';

export interface LivenessResponse {
  readonly status: 'up';
}

export interface ReadinessResponse {
  readonly status: 'down' | 'up';
  readonly dependencies: {
    readonly kafka: DependencyHealth;
    readonly postgres: DependencyHealth;
    readonly redis: DependencyHealth;
  };
}
