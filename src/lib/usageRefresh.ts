// Global usage refresh token store
class UsageRefreshStore {
  private token = 0;
  private listeners = new Set<(token: number) => void>();

  subscribe(callback: (token: number) => void) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  getToken(): number {
    return this.token;
  }

  bump(): void {
    this.token += 1;
    console.log('Usage refresh token bumped to:', this.token);
    this.listeners.forEach(callback => callback(this.token));
  }
}

export const usageRefresh = new UsageRefreshStore();