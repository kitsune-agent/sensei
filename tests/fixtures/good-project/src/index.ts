/** Main entry point for the application */
export function main(): void {
  console.log("Hello from good-project");
}

/** Configuration interface */
export interface AppConfig {
  port: number;
  host: string;
  debug: boolean;
}

/** Create a typed configuration */
export function createConfig(partial: Partial<AppConfig>): AppConfig {
  return {
    port: partial.port ?? 3000,
    host: partial.host ?? "localhost",
    debug: partial.debug ?? false,
  };
}

// Application startup logic
export type Handler<T> = (input: T) => Promise<void>;
