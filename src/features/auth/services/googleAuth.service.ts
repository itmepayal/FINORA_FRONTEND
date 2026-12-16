import { TurboModuleRegistry } from "react-native";
import type * as GoogleSigninModule from "@react-native-google-signin/google-signin";
import googleServices from "../../../../google-services.json";
import { getApiBaseUrl } from "../../../services/apiClient";
import { loginWithGoogleToken } from "../../../services/userApi.service";

export type GoogleAuthResult =
  | { status: "success" }
  | { status: "cancelled" }
  | { status: "unavailable"; reason: string }
  | { status: "error"; message: string };

function readPublicEnv(
  inlined: string | undefined,
  key: string,
): string | undefined {
  const value = inlined ?? process.env?.[key];
  return value && value.trim() ? value.trim() : undefined;
}

type GoogleServicesOAuthClient = {
  client_id?: string;
  client_type?: number;
};

function getGoogleServicesWebClientId(): string | undefined {
  const client = (
    googleServices as {
      client?: {
        oauth_client?: GoogleServicesOAuthClient[];
        services?: {
          appinvite_service?: {
            other_platform_oauth_client?: GoogleServicesOAuthClient[];
          };
        };
      }[];
    }
  )?.client?.[0];

  const allClients: GoogleServicesOAuthClient[] = [
    ...(client?.oauth_client ?? []),
    ...(client?.services?.appinvite_service?.other_platform_oauth_client ?? []),
  ];

  return allClients.find((c) => c.client_type === 3 && c.client_id)?.client_id;
}

function getGoogleWebClientId(): string | undefined {
  return (
    readPublicEnv(
      process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
      "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID",
    ) ?? getGoogleServicesWebClientId()
  );
}

function getFirebaseWebApiKey(): string | undefined {
  const fromEnv = readPublicEnv(
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    "EXPO_PUBLIC_FIREBASE_API_KEY",
  );
  if (fromEnv) return fromEnv;

  const fromFile = (
    googleServices as {
      client?: { api_key?: { current_key?: string }[] }[];
    }
  )?.client?.[0]?.api_key?.[0]?.current_key;
  return fromFile && fromFile.trim() ? fromFile.trim() : undefined;
}

/**
 * Exchanges a Google OAuth ID token for a Firebase Auth ID token so the backend's
 * Firebase Admin SDK (`verifyIdToken`) can verify it server-side.
 */
async function exchangeGoogleTokenForFirebaseIdToken(
  googleIdToken: string,
  firebaseApiKey: string,
): Promise<string> {
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${encodeURIComponent(firebaseApiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        postBody: `id_token=${encodeURIComponent(googleIdToken)}&providerId=google.com`,
        requestUri: "http://localhost",
        returnIdpCredential: true,
        returnSecureToken: true,
      }),
    },
  );

  const payload = (await response.json().catch(() => null)) as {
    idToken?: string;
    error?: { message?: string };
  } | null;

  if (!response.ok || !payload?.idToken) {
    const firebaseMsg = payload?.error?.message;
    if (firebaseMsg === "OPERATION_NOT_ALLOWED") {
      throw new Error(
        "Google Sign-In is not enabled in Firebase Authentication.",
      );
    }
    throw new Error(
      firebaseMsg || "Could not verify Google credentials with Firebase.",
    );
  }

  return payload.idToken;
}

function loadNativeGoogleSignin(): typeof GoogleSigninModule | null {
  if (!TurboModuleRegistry.get("RNGoogleSignin")) {
    return null;
  }
  // Lazy-require avoids TurboModuleRegistry.getEnforcing('RNGoogleSignin') crash at app startup
  // when running an older binary or Expo Go that does not include the native module.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("@react-native-google-signin/google-signin") as typeof GoogleSigninModule;
}

let configuredWebClientId: string | null = null;

export async function signInWithGoogle(): Promise<GoogleAuthResult> {
  const webClientId = getGoogleWebClientId();
  const firebaseApiKey = getFirebaseWebApiKey();
  const apiUrl = getApiBaseUrl();

  if (!webClientId || !firebaseApiKey || !apiUrl) {
    const projectId =
      (googleServices as { project_info?: { project_id?: string } })
        ?.project_info?.project_id ?? "your Firebase project";
    return {
      status: "unavailable",
      reason: !webClientId
        ? `Google Sign-In is not configured yet for ${projectId}: set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (from Firebase Authentication -> Sign-in method -> Google -> Web SDK configuration) or download an updated google-services.json with OAuth clients.`
        : "Google Sign-In requires a Firebase Web API key and a connected Finora authentication backend.",
    };
  }

  const nativeGoogle = loadNativeGoogleSignin();
  if (!nativeGoogle) {
    return {
      status: "unavailable",
      reason:
        "Native Google Sign-In (RNGoogleSignin) is not registered in this binary. Build and install a new EAS Android preview/development APK.",
    };
  }

  const {
    GoogleSignin,
    isCancelledResponse,
    isErrorWithCode,
    isSuccessResponse,
    statusCodes,
  } = nativeGoogle;

  try {
    if (configuredWebClientId !== webClientId) {
      GoogleSignin.configure({ webClientId });
      configuredWebClientId = webClientId;
    }

    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();

    if (isCancelledResponse(response)) {
      return { status: "cancelled" };
    }

    if (!isSuccessResponse(response) || !response.data.idToken) {
      return {
        status: "error",
        message:
          "Google Sign-In did not return a valid ID token. Please try again.",
      };
    }

    const firebaseIdToken = await exchangeGoogleTokenForFirebaseIdToken(
      response.data.idToken,
      firebaseApiKey,
    );

    await loginWithGoogleToken(firebaseIdToken);
    return { status: "success" };
  } catch (err) {
    if (isErrorWithCode(err)) {
      if (err.code === statusCodes.SIGN_IN_CANCELLED) {
        return { status: "cancelled" };
      }
      if (err.code === statusCodes.IN_PROGRESS) {
        return {
          status: "error",
          message: "Google Sign-In is already in progress.",
        };
      }
      if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        return {
          status: "unavailable",
          reason:
            "Google Play Services is unavailable or needs an update on this device.",
        };
      }
    }

    return {
      status: "error",
      message:
        err instanceof Error
          ? err.message
          : "Unable to connect to Google Sign-In. Please try again.",
    };
  }
}
