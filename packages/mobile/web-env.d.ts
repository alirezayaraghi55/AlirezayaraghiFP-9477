// The mobile app type-imports the web API router, whose server code reads
// arbitrary env vars. Allow any key so those server files type-check here too.
declare namespace NodeJS {
  interface ProcessEnv {
    [key: string]: string | undefined;
  }
}
