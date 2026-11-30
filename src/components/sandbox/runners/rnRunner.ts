import { bridgeScript } from "./webRunner";

/**
 * React Native (TS/JS) preview. Inside the sandboxed iframe we load React + Babel from a CDN,
 * compile the user's App with Babel (TypeScript + JSX), and render it with a small React Native
 * shim that maps View/Text/Pressable/FlatList/TextInput/Switch/… onto the web. It simulates
 * layout (flexbox, StyleSheet) and state, so it's a fast preview, not a real device.
 */

const CDN = {
  react: "https://unpkg.com/react@18.3.1/umd/react.development.js",
  reactDom: "https://unpkg.com/react-dom@18.3.1/umd/react-dom.development.js",
  babel: "https://unpkg.com/@babel/standalone@7.26.4/babel.min.js",
};

export type RnPlatform = "ios" | "android";

/** The React Native shim, as source for the iframe (plain ES5 so it runs before Babel). */
const RN_SHIM = String.raw`
(function () {
  var R = React, h = R.createElement, OS = window.__SBX_PLATFORM;
  var UNITLESS = { flex: 1, flexGrow: 1, flexShrink: 1, opacity: 1, zIndex: 1, fontWeight: 1, aspectRatio: 1 };
  function flat(s) {
    if (!s || s === true || typeof s === "number") return {};
    if (Array.isArray(s)) return s.reduce(function (a, x) { return Object.assign(a, flat(x)); }, {});
    return s;
  }
  function val(v) { return v && typeof v === "object" && typeof v.__get === "function" ? v.__get() : v; }
  function px(v) { v = val(v); return typeof v === "number" ? v + "px" : v; }
  function rgba(c, a) {
    if (/^#([0-9a-f]{6})$/i.test(c)) { var n = parseInt(c.slice(1), 16); return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; }
    return c;
  }
  function css(style) {
    var s = flat(style), out = {};
    for (var k in s) {
      var v = val(s[k]);
      if (v == null) continue;
      switch (k) {
        case "paddingHorizontal": out.paddingLeft = out.paddingRight = px(v); break;
        case "paddingVertical": out.paddingTop = out.paddingBottom = px(v); break;
        case "marginHorizontal": out.marginLeft = out.marginRight = px(v); break;
        case "marginVertical": out.marginTop = out.marginBottom = px(v); break;
        case "flex":
          if (v > 0) { out.flexGrow = v; out.flexShrink = 1; out.flexBasis = "0%"; }
          else if (v === 0) { out.flexGrow = 0; out.flexShrink = 0; out.flexBasis = "auto"; }
          else { out.flexGrow = 0; out.flexShrink = 1; }
          break;
        case "shadowColor": case "shadowOpacity": case "shadowRadius": case "shadowOffset":
        case "textAlignVertical": case "tintColor": case "borderCurve": case "includeFontPadding": case "overlayColor":
          break;
        case "elevation": out.boxShadow = "0 " + v / 2 + "px " + v + "px rgba(0,0,0,0.22)"; break;
        case "transform":
          out.transform = Array.isArray(v) ? v.map(function (t) {
            var key = Object.keys(t)[0], x = val(t[key]);
            return key + "(" + (typeof x === "number" && /translate/.test(key) ? x + "px" : x) + ")";
          }).join(" ") : v;
          break;
        case "resizeMode": out.objectFit = v === "stretch" ? "fill" : v === "repeat" ? "none" : v; break;
        case "textDecorationLine": out.textDecoration = v; break;
        default: out[k] = typeof v === "number" && !UNITLESS[k] ? v + "px" : v;
      }
    }
    if (s.shadowColor || s.shadowOpacity || s.shadowRadius) {
      var o = s.shadowOffset || { width: 0, height: 0 };
      out.boxShadow = (o.width || 0) + "px " + (o.height || 0) + "px " + (s.shadowRadius || 0) + "px " + rgba(s.shadowColor || "#000000", s.shadowOpacity == null ? 1 : s.shadowOpacity);
    }
    return out;
  }
  var VIEW = { display: "flex", flexDirection: "column", position: "relative", boxSizing: "border-box", alignItems: "stretch", flexShrink: 0, minWidth: 0, minHeight: 0, borderWidth: 0, borderStyle: "solid", borderColor: "black", margin: 0, padding: 0 };
  var FONT = OS === "ios" ? "-apple-system, 'SF Pro Text', system-ui, sans-serif" : "Roboto, 'Segoe UI', system-ui, sans-serif";

  function pick(props, keys) { var o = {}; keys.forEach(function (k) { if (props[k] !== undefined) o[k] = props[k]; }); return o; }
  function a11y(p) { return { "aria-label": p.accessibilityLabel || p["aria-label"], "data-testid": p.testID, id: p.nativeID }; }

  function View(p) {
    var st = Object.assign({}, VIEW, css(p.style));
    if (p.pointerEvents === "none" || p.pointerEvents === "box-none") st.pointerEvents = "none";
    return h("div", Object.assign(a11y(p), { style: st, onClick: p.onPress || p.onClick }), p.children);
  }
  function Text(p) {
    var st = Object.assign({ display: "inline", whiteSpace: "pre-wrap", wordBreak: "break-word", margin: 0, padding: 0, boxSizing: "border-box", fontFamily: "inherit" }, css(p.style));
    if (p.numberOfLines) Object.assign(st, { display: "-webkit-box", WebkitLineClamp: p.numberOfLines, WebkitBoxOrient: "vertical", overflow: "hidden" });
    if (p.onPress) st.cursor = "pointer";
    return h("span", Object.assign(a11y(p), { style: st, onClick: p.onPress, role: p.onPress ? "button" : undefined }), p.children);
  }
  function Image(p) {
    var src = p.source && (p.source.uri || (typeof p.source === "string" ? p.source : null));
    var st = Object.assign({ display: "block", objectFit: p.resizeMode === "contain" ? "contain" : "cover", flexShrink: 0 }, css(p.style));
    if (!src) return h("div", { style: Object.assign({ background: "#ddd" }, st) });
    return h("img", { src: src, alt: p.accessibilityLabel || p.alt || "", style: st, onLoad: p.onLoad, onError: p.onError });
  }
  function ImageBackground(p) {
    var src = p.source && p.source.uri;
    return h(View, { style: [{ backgroundImage: src ? "url(" + src + ")" : undefined, backgroundSize: "cover", backgroundPosition: "center" }, p.style] }, p.children);
  }
  function ScrollView(p) {
    var horiz = !!p.horizontal;
    var outer = Object.assign({}, VIEW, { flexGrow: 1, flexShrink: 1, overflowX: horiz ? "auto" : "hidden", overflowY: horiz ? "hidden" : "auto", flexDirection: horiz ? "row" : "column" }, css(p.style));
    var inner = Object.assign({}, VIEW, { flexDirection: horiz ? "row" : "column", flexShrink: 0 }, css(p.contentContainerStyle));
    return h("div", Object.assign(a11y(p), { style: outer, onScroll: p.onScroll }), h("div", { style: inner }, p.refreshControl || null, p.children));
  }
  function render(C, props) { return !C ? null : R.isValidElement(C) ? C : h(C, props); }
  function FlatList(p) {
    var data = p.data || [];
    var items = [];
    var cols = p.numColumns || 1;
    data.forEach(function (item, index) {
      var key = p.keyExtractor ? p.keyExtractor(item, index) : item && item.key != null ? item.key : String(index);
      if (index > 0 && p.ItemSeparatorComponent && cols === 1) items.push(h(R.Fragment, { key: key + ":sep" }, render(p.ItemSeparatorComponent)));
      items.push(h(R.Fragment, { key: key }, cols > 1 ? h(View, { style: { width: 100 / cols + "%" } }, p.renderItem({ item: item, index: index })) : p.renderItem({ item: item, index: index })));
    });
    var body = data.length ? items : render(p.ListEmptyComponent);
    var container = [p.contentContainerStyle, cols > 1 ? { flexDirection: "row", flexWrap: "wrap" } : null];
    return h(ScrollView, { horizontal: p.horizontal, style: p.style, contentContainerStyle: container, testID: p.testID }, render(p.ListHeaderComponent), body, render(p.ListFooterComponent));
  }
  function SectionList(p) {
    var out = [];
    (p.sections || []).forEach(function (section, si) {
      out.push(h(R.Fragment, { key: "h" + si }, p.renderSectionHeader ? p.renderSectionHeader({ section: section }) : null));
      (section.data || []).forEach(function (item, index) {
        var key = p.keyExtractor ? p.keyExtractor(item, index) : si + ":" + index;
        out.push(h(R.Fragment, { key: key }, (section.renderItem || p.renderItem)({ item: item, index: index, section: section })));
      });
    });
    return h(ScrollView, { style: p.style, contentContainerStyle: p.contentContainerStyle }, render(p.ListHeaderComponent), out, render(p.ListFooterComponent));
  }
  function TextInput(p) {
    var st = Object.assign({ font: "inherit", fontSize: "14px", border: "0 solid black", outline: "none", background: "transparent", padding: 0, margin: 0, boxSizing: "border-box", minWidth: 0, color: "inherit" }, css(p.style));
    if (p.placeholderTextColor) st["--ph"] = p.placeholderTextColor;
    var common = {
      value: p.value, defaultValue: p.defaultValue, placeholder: p.placeholder, maxLength: p.maxLength, readOnly: p.editable === false,
      autoFocus: p.autoFocus, style: st, "aria-label": p.accessibilityLabel || p.placeholder, className: "rn-input",
      onChange: function (e) { p.onChangeText && p.onChangeText(e.target.value); p.onChange && p.onChange({ nativeEvent: { text: e.target.value } }); },
      onFocus: p.onFocus, onBlur: p.onBlur,
      onKeyDown: function (e) { if (e.key === "Enter" && !p.multiline && p.onSubmitEditing) p.onSubmitEditing({ nativeEvent: { text: e.target.value } }); },
    };
    if (p.multiline) return h("textarea", Object.assign(common, { rows: p.numberOfLines || 3 }));
    var kt = p.keyboardType;
    return h("input", Object.assign(common, {
      type: p.secureTextEntry ? "password" : kt === "email-address" ? "email" : "text",
      inputMode: kt === "numeric" || kt === "number-pad" ? "numeric" : kt === "decimal-pad" ? "decimal" : kt === "phone-pad" ? "tel" : kt === "email-address" ? "email" : undefined,
    }));
  }
  function usePress(p) {
    var s = R.useState(false), pressed = s[0], set = s[1];
    var disabled = !!p.disabled;
    return {
      pressed: pressed,
      handlers: {
        role: "button", tabIndex: disabled ? -1 : 0, "aria-disabled": disabled || undefined,
        onPointerDown: function () { if (!disabled) { set(true); p.onPressIn && p.onPressIn(); } },
        onPointerUp: function () { set(false); p.onPressOut && p.onPressOut(); },
        onPointerLeave: function () { set(false); },
        onClick: function (e) { if (!disabled && p.onPress) p.onPress({ nativeEvent: {} }); },
        onContextMenu: function (e) { if (p.onLongPress) { e.preventDefault(); p.onLongPress(); } },
        onKeyDown: function (e) { if (!disabled && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); p.onPress && p.onPress({ nativeEvent: {} }); } },
      },
    };
  }
  function Pressable(p) {
    var x = usePress(p);
    var style = typeof p.style === "function" ? p.style({ pressed: x.pressed }) : p.style;
    var children = typeof p.children === "function" ? p.children({ pressed: x.pressed }) : p.children;
    return h("div", Object.assign(a11y(p), x.handlers, { style: Object.assign({}, VIEW, { cursor: p.disabled ? "default" : "pointer", userSelect: "none" }, css(style)) }), children);
  }
  function TouchableOpacity(p) {
    var x = usePress(p);
    var st = Object.assign({}, VIEW, { cursor: "pointer", userSelect: "none", transition: "opacity .12s" }, css(p.style));
    if (x.pressed) st.opacity = p.activeOpacity == null ? 0.2 : p.activeOpacity;
    if (p.disabled) st.opacity = st.opacity == null ? 0.5 : st.opacity;
    return h("div", Object.assign(a11y(p), x.handlers, { style: st }), p.children);
  }
  function TouchableHighlight(p) {
    var x = usePress(p);
    var st = Object.assign({}, VIEW, { cursor: "pointer", userSelect: "none" }, css(p.style));
    if (x.pressed) st.backgroundColor = p.underlayColor || "rgba(0,0,0,0.15)";
    return h("div", Object.assign(a11y(p), x.handlers, { style: st }), p.children);
  }
  function TouchableWithoutFeedback(p) {
    var child = R.Children.only(p.children);
    return R.cloneElement(child, { onPress: p.onPress });
  }
  function Button(p) {
    var x = usePress(p), c = p.color || (OS === "ios" ? "#007AFF" : "#2196F3");
    var st = OS === "ios"
      ? { color: p.disabled ? "#9aa0a6" : c, fontSize: "18px", textAlign: "center", padding: "8px", opacity: x.pressed ? 0.3 : 1 }
      : { background: p.disabled ? "#dfdfdf" : c, color: p.disabled ? "#a1a1a1" : "#fff", textTransform: "uppercase", fontWeight: 500, fontSize: "14px", letterSpacing: ".5px", padding: "8px 16px", borderRadius: "2px", textAlign: "center", boxShadow: x.pressed ? "none" : "0 2px 2px rgba(0,0,0,.24)" };
    return h("div", Object.assign(a11y(p), x.handlers, { style: Object.assign({ cursor: "pointer", userSelect: "none" }, st) }), p.title);
  }
  function Switch(p) {
    var on = !!p.value, track = p.trackColor || {};
    var ios = OS === "ios";
    var tr = { position: "relative", width: ios ? "51px" : "36px", height: ios ? "31px" : "14px", borderRadius: "999px", cursor: p.disabled ? "default" : "pointer", transition: "background .2s", flexShrink: 0, background: on ? track.true || (ios ? "#34C759" : "rgba(33,150,243,.5)") : track.false || (ios ? "#e9e9ea" : "#b2b2b2"), margin: ios ? 0 : "8px 4px", opacity: p.disabled ? 0.5 : 1 };
    var th = { position: "absolute", top: ios ? "2px" : "-3px", left: on ? (ios ? "22px" : "16px") : ios ? "2px" : "-2px", width: ios ? "27px" : "20px", height: ios ? "27px" : "20px", borderRadius: "999px", background: p.thumbColor || (on && !ios ? "#2196F3" : "#fff"), boxShadow: "0 2px 4px rgba(0,0,0,.25)", transition: "left .2s" };
    return h("div", { role: "switch", "aria-checked": on, tabIndex: 0, style: tr, onClick: function () { if (!p.disabled && p.onValueChange) p.onValueChange(!on); },
      onKeyDown: function (e) { if ((e.key === " " || e.key === "Enter") && p.onValueChange) { e.preventDefault(); p.onValueChange(!on); } } }, h("div", { style: th }));
  }
  function ActivityIndicator(p) {
    var size = p.size === "large" ? 36 : typeof p.size === "number" ? p.size : 20;
    return h("div", { role: "progressbar", style: { width: size + "px", height: size + "px", border: "3px solid " + (p.color || "#999"), borderTopColor: "transparent", borderRadius: "999px", animation: "rnspin .8s linear infinite", alignSelf: "center" } });
  }
  function StatusBar() { return null; }
  function Modal(p) {
    if (!p.visible) return null;
    return h("div", { style: { position: "fixed", inset: 0, zIndex: 50, display: "flex", flexDirection: "column", background: p.transparent ? "transparent" : "#fff" } }, p.children);
  }

  // Alert.alert → an in-preview dialog (the iframe can't open real ones).
  var alertListeners = [];
  var Alert = { alert: function (title, message, buttons) {
    console.info("Alert:", title, message || "");
    alertListeners.forEach(function (fn) { fn({ title: title, message: message, buttons: buttons && buttons.length ? buttons : [{ text: "OK" }] }); });
  } };
  function AlertHost() {
    var s = R.useState(null), a = s[0], set = s[1];
    R.useEffect(function () { alertListeners.push(set); return function () { alertListeners = alertListeners.filter(function (x) { return x !== set; }); }; }, []);
    if (!a) return null;
    var ios = OS === "ios";
    return h("div", { style: { position: "fixed", inset: 0, zIndex: 100, background: "rgba(0,0,0,.35)", display: "flex", alignItems: "center", justifyContent: "center" } },
      h("div", { role: "alertdialog", style: { width: ios ? "270px" : "280px", background: ios ? "rgba(242,242,247,.97)" : "#fff", borderRadius: ios ? "14px" : "4px", overflow: "hidden", textAlign: ios ? "center" : "left", boxShadow: "0 10px 30px rgba(0,0,0,.3)" } },
        h("div", { style: { padding: ios ? "18px 16px 14px" : "20px 24px 8px" } },
          h("div", { style: { fontWeight: 600, fontSize: "17px", marginBottom: "4px" } }, a.title),
          a.message ? h("div", { style: { fontSize: "13px", color: "#3c3c43" } }, a.message) : null),
        h("div", { style: { display: "flex", flexDirection: ios && a.buttons.length > 2 ? "column" : "row", justifyContent: ios ? "stretch" : "flex-end", borderTop: ios ? "1px solid rgba(60,60,67,.29)" : "none", padding: ios ? 0 : "8px" } },
          a.buttons.map(function (b, i) {
            return h("div", { key: i, role: "button", tabIndex: 0, onClick: function () { set(null); b.onPress && b.onPress(); },
              style: { flex: ios ? 1 : "none", padding: ios ? "11px" : "8px 12px", cursor: "pointer", color: b.style === "destructive" ? "#ff3b30" : ios ? "#007AFF" : "#2196F3", fontWeight: b.style === "cancel" ? 600 : 400, textTransform: ios ? "none" : "uppercase", fontSize: ios ? "17px" : "14px", borderLeft: ios && i > 0 && a.buttons.length <= 2 ? "1px solid rgba(60,60,67,.29)" : "none", borderTop: ios && a.buttons.length > 2 && i > 0 ? "1px solid rgba(60,60,67,.29)" : "none" } }, b.text);
          }))));
  }

  // Animated: enough for fades, slides and spins.
  function AnimatedValue(v) { this._v = v; this._ls = []; }
  AnimatedValue.prototype.__get = function () { return this._v; };
  AnimatedValue.prototype.setValue = function (v) { this._v = v; this._ls.forEach(function (f) { f(); }); };
  AnimatedValue.prototype.addListener = function (f) { var self = this, cb = function () { f({ value: self._v }); }; this._ls.push(cb); return cb; };
  AnimatedValue.prototype.removeAllListeners = function () { this._ls = []; };
  AnimatedValue.prototype.interpolate = function (cfg) {
    var src = this, inR = cfg.inputRange, outR = cfg.outputRange;
    var node = { __get: function () {
      var x = src.__get(), i = 1;
      while (i < inR.length - 1 && x > inR[i]) i++;
      var t = Math.max(0, Math.min(1, (x - inR[i - 1]) / (inR[i] - inR[i - 1] || 1)));
      var a = outR[i - 1], b = outR[i];
      if (typeof a === "number") return a + (b - a) * t;
      var na = parseFloat(a), nb = parseFloat(b), unit = String(a).replace(/^[-\d.]+/, "");
      return na + (nb - na) * t + unit;
    }, _ls: src._ls, interpolate: AnimatedValue.prototype.interpolate };
    return node;
  };
  function run(value, toValue, duration, easing, cb) {
    var from = value.__get(), start = performance.now(), stopped = false;
    function step(now) {
      if (stopped) return;
      var t = Math.min(1, (now - start) / (duration || 1));
      var e = easing ? easing(t) : 0.5 - Math.cos(t * Math.PI) / 2;
      value.setValue(from + (toValue - from) * e);
      if (t < 1) requestAnimationFrame(step); else cb && cb({ finished: true });
    }
    requestAnimationFrame(step);
    return function () { stopped = true; };
  }
  function anim(value, cfg, dur) {
    var stop = null;
    return { start: function (cb) { stop = run(value, cfg.toValue, cfg.duration != null ? cfg.duration : dur, cfg.easing, cb); }, stop: function () { stop && stop(); }, reset: function () {} };
  }
  function seq(list) { return { start: function (cb) { var i = 0; (function next() { if (i >= list.length) return cb && cb({ finished: true }); list[i++].start(next); })(); }, stop: function () {} }; }
  function par(list) { return { start: function (cb) { var n = list.length; if (!n) return cb && cb({ finished: true }); list.forEach(function (a) { a.start(function () { if (--n === 0 && cb) cb({ finished: true }); }); }); }, stop: function () {} }; }
  function loop(a, cfg) { var n = (cfg && cfg.iterations) || -1; return { start: function () { (function go() { if (n-- === 0) return; a.start(go); })(); }, stop: function () { n = 0; } }; }
  function animated(Comp) {
    return function AnimatedComponent(p) {
      var f = R.useState(0)[1];
      var values = [];
      (function collect(s) { if (!s) return; if (Array.isArray(s)) return s.forEach(collect); if (typeof s !== "object") return;
        for (var k in s) { var v = s[k]; if (v && v._ls) values.push(v); else if (Array.isArray(v)) v.forEach(function (t) { for (var kk in t) if (t[kk] && t[kk]._ls) values.push(t[kk]); }); } })(p.style);
      R.useEffect(function () {
        var cb = function () { f(function (x) { return x + 1; }); };
        values.forEach(function (v) { v._ls.push(cb); });
        return function () { values.forEach(function (v) { var i = v._ls.indexOf(cb); if (i >= 0) v._ls.splice(i, 1); }); };
      });
      return h(Comp, p);
    };
  }
  var Easing = { linear: function (t) { return t; }, ease: function (t) { return 0.5 - Math.cos(t * Math.PI) / 2; }, quad: function (t) { return t * t; }, cubic: function (t) { return t * t * t; },
    in: function (f) { return f; }, out: function (f) { return function (t) { return 1 - f(1 - t); }; }, inOut: function (f) { return function (t) { return t < 0.5 ? f(t * 2) / 2 : 1 - f((1 - t) * 2) / 2; }; },
    bezier: function () { return function (t) { return 0.5 - Math.cos(t * Math.PI) / 2; }; } };
  var Animated = {
    Value: AnimatedValue, View: animated(View), Text: animated(Text), Image: animated(Image), ScrollView: animated(ScrollView),
    timing: function (v, c) { return anim(v, c, 300); }, spring: function (v, c) { return anim(v, c, 450); },
    sequence: seq, parallel: par, loop: loop, delay: function (ms) { return { start: function (cb) { setTimeout(function () { cb && cb({ finished: true }); }, ms); } }; },
    createAnimatedComponent: animated,
  };

  function useWindowDimensions() {
    var s = R.useState({ width: innerWidth, height: innerHeight, scale: 2, fontScale: 1 }), d = s[0], set = s[1];
    R.useEffect(function () { var on = function () { set({ width: innerWidth, height: innerHeight, scale: 2, fontScale: 1 }); }; addEventListener("resize", on); return function () { removeEventListener("resize", on); }; }, []);
    return d;
  }
  function useColorScheme() { return matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; }

  var StyleSheet = {
    create: function (o) { return o; },
    flatten: flat,
    compose: function (a, b) { return [a, b]; },
    hairlineWidth: 1,
    absoluteFill: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 },
    absoluteFillObject: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 },
  };

  window.__RN = {
    View: View, Text: Text, Image: Image, ImageBackground: ImageBackground, ScrollView: ScrollView, FlatList: FlatList, SectionList: SectionList,
    TextInput: TextInput, Pressable: Pressable, TouchableOpacity: TouchableOpacity, TouchableHighlight: TouchableHighlight,
    TouchableWithoutFeedback: TouchableWithoutFeedback, Button: Button, Switch: Switch, ActivityIndicator: ActivityIndicator,
    SafeAreaView: View, KeyboardAvoidingView: View, StatusBar: StatusBar, Modal: Modal, Alert: Alert, Animated: Animated, Easing: Easing,
    StyleSheet: StyleSheet, Platform: { OS: OS, Version: OS === "ios" ? "17.0" : 34, select: function (o) { return o[OS] !== undefined ? o[OS] : o.native !== undefined ? o.native : o.default; } },
    Dimensions: { get: function () { return { width: innerWidth, height: innerHeight, scale: 2, fontScale: 1 }; }, addEventListener: function () { return { remove: function () {} }; } },
    PixelRatio: { get: function () { return 2; }, roundToNearestPixel: function (x) { return x; } },
    Linking: { openURL: function (u) { console.info("Linking.openURL:", u); return Promise.resolve(); }, canOpenURL: function () { return Promise.resolve(true); } },
    Keyboard: { dismiss: function () { document.activeElement && document.activeElement.blur && document.activeElement.blur(); }, addListener: function () { return { remove: function () {} }; } },
    Vibration: { vibrate: function () { console.info("Vibration.vibrate()"); } },
    useWindowDimensions: useWindowDimensions, useColorScheme: useColorScheme, I18nManager: { isRTL: false },
  };
  window.__RN_AlertHost = AlertHost;
  window.__RN_FONT = FONT;
})();
`;

/** Boot: compile with Babel, resolve imports, render, show a red error screen on failure. */
const BOOT = String.raw`
(function () {
  function redbox(title, msg) {
    var root = document.getElementById("root");
    root.innerHTML = "";
    var box = document.createElement("div");
    box.className = "redbox";
    var t = document.createElement("strong"); t.textContent = title;
    var pre = document.createElement("pre"); pre.textContent = msg;
    box.appendChild(t); box.appendChild(pre); root.appendChild(box);
    console.error(title + ": " + msg.split("\n")[0]);
  }
  if (window.__sbxLoadFail || !window.React || !window.ReactDOM || !window.Babel || !window.__RN) {
    return redbox("Preview runtime didn't load", "The React Native preview needs an internet connection to load React and Babel from unpkg.com.");
  }
  var R = window.React, h = R.createElement, RN = window.__RN;
  // Automatic JSX runtime on top of createElement. jsxs gets static children, which are spread
  // as arguments so React doesn't ask for keys on them (same as the real runtime).
  function make(spread) {
    return function (type, props, key) {
      var p = Object.assign({}, props), c = p.children;
      delete p.children;
      if (key !== undefined) p.key = key;
      if (c === undefined) return h(type, p);
      return spread && Array.isArray(c) ? h.apply(null, [type, p].concat(c)) : h(type, p, c);
    };
  }
  var jsxRuntime = { jsx: make(false), jsxs: make(true), Fragment: R.Fragment };
  var MODULES = {
    react: R,
    "react/jsx-runtime": jsxRuntime,
    "react/jsx-dev-runtime": Object.assign({ jsxDEV: jsxRuntime.jsx }, jsxRuntime),
    "react-native": RN,
    "expo-status-bar": { StatusBar: RN.StatusBar },
    "react-native-safe-area-context": { SafeAreaView: RN.View, SafeAreaProvider: function (p) { return p.children; }, useSafeAreaInsets: function () { return { top: 0, bottom: 0, left: 0, right: 0 }; } },
  };
  function req(name) {
    if (MODULES[name]) return MODULES[name];
    throw new Error('"' + name + '" isn\'t available in the preview. Supported: react, react-native, expo-status-bar, react-native-safe-area-context.');
  }
  var compiled;
  try {
    var ts = window.__SBX_LANG === "tsx";
    compiled = Babel.transform(window.__SBX_CODE, {
      filename: ts ? "App.tsx" : "App.jsx",
      sourceType: "module",
      presets: (ts ? [["typescript", { isTSX: true, allExtensions: true }]] : []).concat([["react", { runtime: "automatic" }]]),
      plugins: ["transform-modules-commonjs"],
    }).code;
  } catch (e) {
    return redbox("Syntax error", String(e.message || e));
  }
  var mod = { exports: {} };
  try {
    new Function("require", "module", "exports", compiled)(req, mod, mod.exports);
  } catch (e) {
    return redbox("Error while loading App", String(e && e.stack ? e.message + "\n\n" + e.stack.split("\n").slice(1, 4).join("\n") : e));
  }
  var App = mod.exports.default || mod.exports.App;
  if (typeof App !== "function") return redbox("Nothing to show", "Export your root component: export default function App() { … }");
  class Boundary extends R.Component {
    constructor(p) { super(p); this.state = { error: null }; }
    static getDerivedStateFromError(error) { return { error: error }; }
    componentDidCatch(error) { console.error(String(error && error.message || error)); }
    render() {
      if (!this.state.error) return this.props.children;
      var e = this.state.error;
      return h("div", { className: "redbox" }, h("strong", null, "Render error"), h("pre", null, String(e && e.message || e)));
    }
  }
  ReactDOM.createRoot(document.getElementById("root")).render(h(Boundary, null, h(App), h(window.__RN_AlertHost)));
})();
`;

const json = (v: string) =>
  JSON.stringify(v)
    .replace(/<\/(script)/gi, "<\\/$1")
    // Line/paragraph separators are valid in JSON but end a line in older JS parsers.
    .replace(new RegExp("\u2028", "g"), "\\u2028")
    .replace(new RegExp("\u2029", "g"), "\\u2029");

export const buildRnDocument = (code: string, lang: "tsx" | "jsx", platform: RnPlatform, token: string) => `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<script>${bridgeScript(token)}</script>
<style>
  html, body, #root { height: 100%; margin: 0; }
  body { font-family: ${platform === "ios" ? "-apple-system, 'SF Pro Text', system-ui, sans-serif" : "Roboto, 'Segoe UI', system-ui, sans-serif"}; font-size: 14px; color: #000; background: #fff; -webkit-font-smoothing: antialiased; overflow: hidden; }
  #root { display: flex; flex-direction: column; }
  #root > * { flex: 1 1 auto; min-height: 0; }
  .rn-input::placeholder { color: var(--ph, #9aa0a6); }
  ::-webkit-scrollbar { width: 0; height: 0; }
  @keyframes rnspin { to { transform: rotate(360deg); } }
  .redbox { position: fixed; inset: 0; background: #c62828; color: #fff; padding: 20px; overflow: auto; font-family: ui-monospace, Menlo, monospace; font-size: 12px; z-index: 999; }
  .redbox strong { display: block; font-size: 16px; margin-bottom: 10px; font-family: system-ui, sans-serif; }
  .redbox pre { white-space: pre-wrap; margin: 0; }
  .loading { display: grid; place-items: center; height: 100%; color: #888; font: 13px system-ui, sans-serif; }
</style>
<script>window.__SBX_PLATFORM = ${JSON.stringify(platform)}; window.__SBX_LANG = ${JSON.stringify(lang)}; window.__SBX_CODE = ${json(code)};</script>
<script src="${CDN.react}" crossorigin onerror="window.__sbxLoadFail=1"></script>
<script src="${CDN.reactDom}" crossorigin onerror="window.__sbxLoadFail=1"></script>
<script src="${CDN.babel}" crossorigin onerror="window.__sbxLoadFail=1"></script>
</head><body><div id="root"><div class="loading">Starting preview…</div></div>
<script>if (window.React) {${RN_SHIM}}</script>
<script>${BOOT}</script>
</body></html>`;
