/** Local, offline analysis utilities. No hosted AI gateway or API credentials are used. */
export const ANALYSIS_MODEL = "local-extractive-analysis";
export const CHAT_MODEL = "local-paper-context";
export function gatewayError(status: number, body: string): Error { return new Error(`Local analysis error [${status}]: ${body.slice(0, 300)}`); }
