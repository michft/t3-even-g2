import { requireOptionalNativeModule } from "expo";
import { startOpeningClientDatabase } from "./lib/launchDatabase";
import { startLaunchReads } from "./lib/launchReads";
import { readLaunchURL } from "./lib/launchURL";

/** Select the isolated root before normal startup or App imports can open saved connections. */
function nativeConnectionSmokeEnabled(): boolean {
  try {
    return (
      requireOptionalNativeModule<{
        getNativeConnectionSmokeEnabled?: () => boolean;
      }>("T3NativeControls")?.getNativeConnectionSmokeEnabled?.() === true
    );
  } catch {
    return false;
  }
}

/** Skip saved credentials and the client database for isolated verification. */
export const isNativeConnectionSmoke = nativeConnectionSmokeEnabled();

// A bare import in `index.ts` runs this before the slow modules load.
if (!isNativeConnectionSmoke) {
  try {
    startLaunchReads();
    startOpeningClientDatabase();
    readLaunchURL().catch(() => undefined);
  } catch (error) {
    // Each consumer reads again by itself.
    console.warn("[launch] could not start reading native storage", error);
  }
}
