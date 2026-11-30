import axios from "axios";
import { BASE_URL } from "../../../lib/baseUrl";

/**
 * Rust: compiled and run by our server, which forwards to a Rust Playground-compatible runner
 * with strict size, time and rate limits (see server/src/services/rustRunner.service.js).
 */
export interface RustResult {
  success: boolean;
  stdout: string;
  stderr: string;
  exitDetail: string;
  durationMs: number;
}

export const RUST_CODE_LIMIT = 50_000;

export const runRust = async (code: string, signal?: AbortSignal): Promise<RustResult> => {
  const { data } = await axios.post(`${BASE_URL}/api/sandbox/run/rust`, { code }, { signal, timeout: 40_000, headers: { "X-Requested-With": "XMLHttpRequest" } });
  return data.data as RustResult;
};
