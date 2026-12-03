export const theme = {
  background: "#FBF9F5", surface: "#FFFEFC", text: "#202A3C",
  muted: "#615E58", subtle: "#534E49", border: "#DCD7CE",
  primary: "#202A3C", primaryPressed: "#384559", primarySoft: "#EAE6DE",
  primaryFaint: "#F2EEE8", accent: "#96442C", folderPaper: "#DAD0DE", folderBlue: "#CEDCE1",
  warning: "#89441E", warningSoft: "#FBEDDC", warningBorder: "#B68765", warningText: "#703B1D",
  error: "#982A2A", errorSoft: "#FBECE8", errorBorder: "#CA8F82", success: "#37604D",
  onPrimary: "#FFFFFF", onError: "#FFFFFF",
  hero: "#202A3C", heroText: "#FBF9F5", heroMuted: "#E7DDD1", heroBorder: "#657083"
} as const;

export type MatrivaTheme = { readonly [Key in keyof typeof theme]: string };

export const darkTheme: MatrivaTheme = {
  background: "#222B3B", surface: "#293344", text: "#F4EFE6",
  muted: "#CDC7BC", subtle: "#D9D3CA", border: "#515863",
  primary: "#F4EFE6", primaryPressed: "#D9D3CA", primarySoft: "#3A4351",
  primaryFaint: "#303A4A", accent: "#EFB39A", folderPaper: "#494354", folderBlue: "#354954",
  warning: "#F3C697", warningSoft: "#3D3027", warningBorder: "#A97B50", warningText: "#FFE1B7",
  error: "#FFB4AB", errorSoft: "#442C2B", errorBorder: "#AD756E", success: "#B7D7C6",
  onPrimary: "#202A3C", onError: "#3C100D",
  hero: "#192232", heroText: "#FBF9F5", heroMuted: "#E7DDD1", heroBorder: "#657083"
};
