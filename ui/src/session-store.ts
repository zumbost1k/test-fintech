export class SessionStore {
  constructor(private readonly key: string) {}

  clear(): void {
    sessionStorage.removeItem(this.key);
  }

  read(): string | null {
    return sessionStorage.getItem(this.key);
  }

  write(token: string): void {
    sessionStorage.setItem(this.key, token);
  }
}
