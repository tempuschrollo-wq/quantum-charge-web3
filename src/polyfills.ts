import { Buffer } from 'buffer';

/** Must run before any @solana/spl-token import (ESM evaluates imports before module body). */
if (typeof globalThis.Buffer === 'undefined') {
  globalThis.Buffer = Buffer;
}
