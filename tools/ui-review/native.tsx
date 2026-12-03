// Local browser verification only. No native permissions, accounts or API calls.
import React, { forwardRef, useImperativeHandle, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const query = new URLSearchParams(location.search);
export const useColorScheme = () => query.get("appearance") === "dark" ? "dark" : "light";
export const useWindowDimensions = () => ({ width: Math.min(innerWidth, Number(query.get("width") || 390)), height: innerHeight, fontScale: Number(query.get("scale") || 1), scale: 1 });
const flatten = (value: any): any => Array.isArray(value) ? Object.assign({}, ...value.filter(Boolean).map(flatten)) : value || {};
const css = (value: any) => {
  const result = { ...flatten(value) };
  for (const prefix of ["padding", "margin"]) {
    for (const [axis, sides] of [["Horizontal", ["Left", "Right"]], ["Vertical", ["Top", "Bottom"]]] as const) {
      const key = `${prefix}${axis}`;
      if (result[key] !== undefined) { for (const side of sides) result[`${prefix}${side}`] = result[key]; delete result[key]; }
    }
  }
  const scale = Number(query.get("scale") || 1);
  for (const key of ["fontSize", "lineHeight"]) if (typeof result[key] === "number") result[key] = `${result[key] * scale}px`;
  if (result.transform) delete result.transform;
  delete result.shadowOffset;
  return result;
};
const role = (value: string) => value === "header" ? "heading" : value;
export const StyleSheet = { create: (value: any) => value, hairlineWidth: 1, absoluteFill: { position: "absolute", inset: 0 } };
export const Platform = { OS: "ios", select: (value: any) => value.ios ?? value.default };
export const View = forwardRef<any, any>(({ children, style, accessibilityRole, accessibilityLabel, testID }, ref) => <div ref={ref} data-testid={testID} role={role(accessibilityRole)} aria-label={accessibilityLabel} style={{ position: "relative", display: "flex", flexDirection: "column", boxSizing: "border-box", minWidth: 0, ...css(style) }}>{children}</div>);
export const SafeAreaView = View;
export const KeyboardAvoidingView = View;
export const InputAccessoryView = () => null;
export const Text = ({ children, style, accessibilityRole, accessibilityLiveRegion }: any) => <span role={role(accessibilityRole)} aria-live={accessibilityLiveRegion} style={{ whiteSpace: "pre-wrap", ...css(style) }}>{children}</span>;
export const Pressable = ({ children, style, disabled, accessibilityLabel, accessibilityRole, accessibilityState, onPress }: any) => <button type="button" disabled={disabled} aria-label={accessibilityLabel} role={role(accessibilityRole)} aria-checked={accessibilityState?.checked} aria-pressed={accessibilityState?.selected} onClick={onPress} style={{ display: "flex", flexDirection: "column", border: 0, background: "transparent", font: "inherit", textAlign: "left", boxSizing: "border-box", ...css(typeof style === "function" ? style({ pressed: false }) : style) }}>{children}</button>;
export const TextInput = forwardRef<any, any>(({ value, onChangeText, style, accessibilityLabel, placeholder, multiline, editable = true }, ref) => React.createElement(multiline ? "textarea" : "input", { ref, value, disabled: !editable, "aria-label": accessibilityLabel, placeholder, onChange: (event: any) => onChangeText?.(event.target.value), style: { minWidth: 0, ...css(style) } }));
export const Switch = ({ value, onValueChange, accessibilityLabel, disabled }: any) => <input type="checkbox" role="switch" aria-label={accessibilityLabel} checked={value} disabled={disabled} onChange={event => onValueChange(event.target.checked)} />;
export const ScrollView = forwardRef<any, any>(({ children, style, contentContainerStyle, horizontal }, ref) => {
  const element = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => ({ getScrollResponder: () => ({ scrollResponderScrollNativeHandleToKeyboard() {} }) }));
  return <div ref={element} style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexShrink: 1, overflow: "auto", minHeight: 0, ...css(style) }}><div style={{ display: "flex", flexDirection: horizontal ? "row" : "column", boxSizing: "border-box", ...css(contentContainerStyle) }}>{children}</div></div>;
});
export const ActivityIndicator = ({ accessibilityLabel }: any) => <span role="progressbar" aria-label={accessibilityLabel}>◌</span>;
export const Modal = ({ children, visible }: any) => visible ? createPortal(<div role="dialog" aria-modal="true" style={{ position: "fixed", inset: 0, display: "flex", flexDirection: "column", zIndex: 1000 }}>{children}</div>, document.body) : null;
export const Image = ({ accessibilityLabel, style, source, resizeMode, blurRadius }: any) => {
  // Native auth headers are unavailable here. Only bundled artwork belongs in the fixture.
  if (typeof source !== "string" || !source.startsWith("data:image/")) {
    return <div role="img" aria-label={accessibilityLabel} style={css(style)} />;
  }
  const { tintColor, ...imageStyle } = css(style);
  if (tintColor) return <div aria-hidden="true" style={{ ...imageStyle, backgroundColor: tintColor, mask: `url("${source}") center / ${resizeMode === "stretch" ? "100% 100%" : "contain"} no-repeat` }} />;
  return <img alt={accessibilityLabel ?? ""} src={source} style={{ ...imageStyle, objectFit: resizeMode, filter: blurRadius ? `blur(${blurRadius}px)` : undefined }} />;
};
export const ImageBackground = View;
export const Keyboard = { dismiss() {} };
export const Linking = { openURL: async () => {} };
export const StatusBar = { currentHeight: 0 };
export const findNodeHandle = () => null;
export const MaterialCommunityIcons = ({ name }: any) => <span aria-hidden="true">{name === "dots-horizontal" ? "⋯" : "◇"}</span>;
export const Animated = { Value: class { interpolate() { return 0; } }, View, timing: () => ({ start() {} }), spring: () => ({ start() {} }) };
export const PanResponder = { create: () => ({ panHandlers: {} }) };
export const WebView = () => <div>Dokumentvisning kræver en native enhed.</div>;
let alert: any = null;
const listeners = new Set<() => void>();
export const Alert = { alert(title: string, message: string, buttons: any[]) { alert = { title, message, buttons }; listeners.forEach(callback => callback()); } };
export function PreviewAlerts() {
  const state = useSyncExternalStore(callback => { listeners.add(callback); return () => { listeners.delete(callback); }; }, () => alert);
  return state ? createPortal(<div role="alertdialog" aria-label={state.title} style={{ position: "fixed", inset: 0, background: "#0008", zIndex: 2000, display: "grid", placeItems: "center" }}><div style={{ padding: 24, background: "white", color: "#173D32", maxWidth: 340 }}><h2>{state.title}</h2><p>{state.message}</p>{state.buttons?.map((button: any) => <button key={button.text} onClick={() => { alert = null; listeners.forEach(callback => callback()); button.onPress?.(); }}>{button.text}</button>)}</div></div>, document.body) : null;
}
export default ({ children }: any) => <>{children}</>;
