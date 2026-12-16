import { Saira_400Regular } from "@expo-google-fonts/saira/400Regular";
import { Saira_500Medium } from "@expo-google-fonts/saira/500Medium";
import { Saira_600SemiBold } from "@expo-google-fonts/saira/600SemiBold";
import { Saira_700Bold } from "@expo-google-fonts/saira/700Bold";

/** The exact font families registered at startup by Expo Font. */
export const sairaFonts = {
  "Saira-Regular": Saira_400Regular,
  "Saira-Medium": Saira_500Medium,
  "Saira-SemiBold": Saira_600SemiBold,
  "Saira-Bold": Saira_700Bold,
} as const;

export const registeredFontFamilies = Object.keys(sairaFonts);
