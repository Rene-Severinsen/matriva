// Browser adapter used only by the local review tool; never included in the app.
import React, { createContext, useContext, useSyncExternalStore } from "react";
// Match a review panel's fixed background without changing the native app theme.
export const ReviewColorScheme = createContext<"light" | "dark" | null>(null);
export const useColorScheme = () => {
  const override = useContext(ReviewColorScheme);
  const query = () => window.matchMedia("(prefers-color-scheme: dark)");
  const dark = useSyncExternalStore(callback => { const media = query(); media.addEventListener("change", callback); return () => media.removeEventListener("change", callback); }, () => query().matches, () => false);
  return override ?? (dark ? "dark" : "light");
};
const flatten = (value: any): any => Array.isArray(value) ? Object.assign({},...value.filter(Boolean).map(flatten)) : value??{};
const css = (value: any) => {
  const style = {...flatten(value)};
  if(typeof style.lineHeight === "number") style.lineHeight += "px";
  if(Array.isArray(style.transform)) style.transform = style.transform.map((entry:any)=>Object.entries(entry).map(([key,v])=>`${key}(${typeof v === "number" ? `${v}px`:v})`).join(" ")).join(" ");
  if(style.aspectRatio) style.aspectRatio = String(style.aspectRatio);
  return style;
};
export const StyleSheet = { create: (value:any)=>value };
export const View = ({children,style,accessibilityRole,accessibilityLabel,testID}:any) => <div data-testid={testID} role={accessibilityRole} aria-label={accessibilityLabel} style={{display:"flex",flexDirection:"column",boxSizing:"border-box",minWidth:0,...css(style)}}>{children}</div>;
export const Text = ({children,style,accessibilityRole,accessibilityLiveRegion}:any) => <span role={accessibilityRole === "header"?"heading":accessibilityRole === "alert"?"alert":undefined} aria-live={accessibilityLiveRegion} style={{whiteSpace:"pre-wrap",...css(style)}}>{children}</span>;
export const Pressable = ({children,style,disabled,accessibilityLabel,accessibilityRole,accessibilityState,onPress,testID}:any) => <button type="button" data-testid={testID} disabled={disabled} aria-label={accessibilityLabel} role={accessibilityRole} aria-checked={accessibilityState?.checked} onClick={onPress} style={{display:"flex",flexDirection:"column",border:0,background:"transparent",font:"inherit",textAlign:"left",boxSizing:"border-box",...css(typeof style === "function" ? style({pressed:false}):style)}}>{children}</button>;
export const Image = ({source,style,accessibilityLabel,onLoad,onError}:any) => <img alt={accessibilityLabel} src={source.uri} style={{display:"block",objectFit:"contain",...css(style)}} onLoad={event=>onLoad?.({nativeEvent:{source:{width:event.currentTarget.naturalWidth,height:event.currentTarget.naturalHeight}}})} onError={onError}/>;
export const ActivityIndicator = ({accessibilityLabel}:any) => <span role="progressbar" aria-label={accessibilityLabel}>◌</span>;
export const Modal = ({children,visible}:any) => visible?<div role="dialog" aria-modal="true" style={{position:"fixed",inset:0,zIndex:1000,display:"flex",flexDirection:"column"}}>{children}</div>:null;
export const ScrollView = ({children}:any) => <div style={{overflowY:"auto"}}>{children}</div>;
