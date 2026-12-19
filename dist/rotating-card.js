/*! rotating-card 1.0.0 | MIT License */
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __decorateClass = (decorators, target, key, kind) => {
  var result = kind > 1 ? void 0 : kind ? __getOwnPropDesc(target, key) : target;
  for (var i7 = decorators.length - 1, decorator; i7 >= 0; i7--)
    if (decorator = decorators[i7])
      result = (kind ? decorator(target, key, result) : decorator(result)) || result;
  if (kind && result) __defProp(target, key, result);
  return result;
};

// node_modules/@lit/reactive-element/css-tag.js
var t = globalThis;
var e = t.ShadowRoot && (void 0 === t.ShadyCSS || t.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype;
var s = /* @__PURE__ */ Symbol();
var o = /* @__PURE__ */ new WeakMap();
var n = class {
  constructor(t5, e7, o6) {
    if (this._$cssResult$ = true, o6 !== s) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t5, this.t = e7;
  }
  get styleSheet() {
    let t5 = this.o;
    const s4 = this.t;
    if (e && void 0 === t5) {
      const e7 = void 0 !== s4 && 1 === s4.length;
      e7 && (t5 = o.get(s4)), void 0 === t5 && ((this.o = t5 = new CSSStyleSheet()).replaceSync(this.cssText), e7 && o.set(s4, t5));
    }
    return t5;
  }
  toString() {
    return this.cssText;
  }
};
var r = (t5) => new n("string" == typeof t5 ? t5 : t5 + "", void 0, s);
var i = (t5, ...e7) => {
  const o6 = 1 === t5.length ? t5[0] : e7.reduce((e8, s4, o7) => e8 + ((t6) => {
    if (true === t6._$cssResult$) return t6.cssText;
    if ("number" == typeof t6) return t6;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + t6 + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s4) + t5[o7 + 1], t5[0]);
  return new n(o6, t5, s);
};
var S = (s4, o6) => {
  if (e) s4.adoptedStyleSheets = o6.map((t5) => t5 instanceof CSSStyleSheet ? t5 : t5.styleSheet);
  else for (const e7 of o6) {
    const o7 = document.createElement("style"), n5 = t.litNonce;
    void 0 !== n5 && o7.setAttribute("nonce", n5), o7.textContent = e7.cssText, s4.appendChild(o7);
  }
};
var c = e ? (t5) => t5 : (t5) => t5 instanceof CSSStyleSheet ? ((t6) => {
  let e7 = "";
  for (const s4 of t6.cssRules) e7 += s4.cssText;
  return r(e7);
})(t5) : t5;

// node_modules/@lit/reactive-element/reactive-element.js
var { is: i2, defineProperty: e2, getOwnPropertyDescriptor: h, getOwnPropertyNames: r2, getOwnPropertySymbols: o2, getPrototypeOf: n2 } = Object;
var a = globalThis;
var c2 = a.trustedTypes;
var l = c2 ? c2.emptyScript : "";
var p = a.reactiveElementPolyfillSupport;
var d = (t5, s4) => t5;
var u = { toAttribute(t5, s4) {
  switch (s4) {
    case Boolean:
      t5 = t5 ? l : null;
      break;
    case Object:
    case Array:
      t5 = null == t5 ? t5 : JSON.stringify(t5);
  }
  return t5;
}, fromAttribute(t5, s4) {
  let i7 = t5;
  switch (s4) {
    case Boolean:
      i7 = null !== t5;
      break;
    case Number:
      i7 = null === t5 ? null : Number(t5);
      break;
    case Object:
    case Array:
      try {
        i7 = JSON.parse(t5);
      } catch (t6) {
        i7 = null;
      }
  }
  return i7;
} };
var f = (t5, s4) => !i2(t5, s4);
var b = { attribute: true, type: String, converter: u, reflect: false, useDefault: false, hasChanged: f };
Symbol.metadata ?? (Symbol.metadata = /* @__PURE__ */ Symbol("metadata")), a.litPropertyMetadata ?? (a.litPropertyMetadata = /* @__PURE__ */ new WeakMap());
var y = class extends HTMLElement {
  static addInitializer(t5) {
    this._$Ei(), (this.l ?? (this.l = [])).push(t5);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t5, s4 = b) {
    if (s4.state && (s4.attribute = false), this._$Ei(), this.prototype.hasOwnProperty(t5) && ((s4 = Object.create(s4)).wrapped = true), this.elementProperties.set(t5, s4), !s4.noAccessor) {
      const i7 = /* @__PURE__ */ Symbol(), h3 = this.getPropertyDescriptor(t5, i7, s4);
      void 0 !== h3 && e2(this.prototype, t5, h3);
    }
  }
  static getPropertyDescriptor(t5, s4, i7) {
    const { get: e7, set: r6 } = h(this.prototype, t5) ?? { get() {
      return this[s4];
    }, set(t6) {
      this[s4] = t6;
    } };
    return { get: e7, set(s5) {
      const h3 = e7?.call(this);
      r6?.call(this, s5), this.requestUpdate(t5, h3, i7);
    }, configurable: true, enumerable: true };
  }
  static getPropertyOptions(t5) {
    return this.elementProperties.get(t5) ?? b;
  }
  static _$Ei() {
    if (this.hasOwnProperty(d("elementProperties"))) return;
    const t5 = n2(this);
    t5.finalize(), void 0 !== t5.l && (this.l = [...t5.l]), this.elementProperties = new Map(t5.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(d("finalized"))) return;
    if (this.finalized = true, this._$Ei(), this.hasOwnProperty(d("properties"))) {
      const t6 = this.properties, s4 = [...r2(t6), ...o2(t6)];
      for (const i7 of s4) this.createProperty(i7, t6[i7]);
    }
    const t5 = this[Symbol.metadata];
    if (null !== t5) {
      const s4 = litPropertyMetadata.get(t5);
      if (void 0 !== s4) for (const [t6, i7] of s4) this.elementProperties.set(t6, i7);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t6, s4] of this.elementProperties) {
      const i7 = this._$Eu(t6, s4);
      void 0 !== i7 && this._$Eh.set(i7, t6);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(s4) {
    const i7 = [];
    if (Array.isArray(s4)) {
      const e7 = new Set(s4.flat(1 / 0).reverse());
      for (const s5 of e7) i7.unshift(c(s5));
    } else void 0 !== s4 && i7.push(c(s4));
    return i7;
  }
  static _$Eu(t5, s4) {
    const i7 = s4.attribute;
    return false === i7 ? void 0 : "string" == typeof i7 ? i7 : "string" == typeof t5 ? t5.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = false, this.hasUpdated = false, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((t5) => this.enableUpdating = t5), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t5) => t5(this));
  }
  addController(t5) {
    (this._$EO ?? (this._$EO = /* @__PURE__ */ new Set())).add(t5), void 0 !== this.renderRoot && this.isConnected && t5.hostConnected?.();
  }
  removeController(t5) {
    this._$EO?.delete(t5);
  }
  _$E_() {
    const t5 = /* @__PURE__ */ new Map(), s4 = this.constructor.elementProperties;
    for (const i7 of s4.keys()) this.hasOwnProperty(i7) && (t5.set(i7, this[i7]), delete this[i7]);
    t5.size > 0 && (this._$Ep = t5);
  }
  createRenderRoot() {
    const t5 = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return S(t5, this.constructor.elementStyles), t5;
  }
  connectedCallback() {
    this.renderRoot ?? (this.renderRoot = this.createRenderRoot()), this.enableUpdating(true), this._$EO?.forEach((t5) => t5.hostConnected?.());
  }
  enableUpdating(t5) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t5) => t5.hostDisconnected?.());
  }
  attributeChangedCallback(t5, s4, i7) {
    this._$AK(t5, i7);
  }
  _$ET(t5, s4) {
    const i7 = this.constructor.elementProperties.get(t5), e7 = this.constructor._$Eu(t5, i7);
    if (void 0 !== e7 && true === i7.reflect) {
      const h3 = (void 0 !== i7.converter?.toAttribute ? i7.converter : u).toAttribute(s4, i7.type);
      this._$Em = t5, null == h3 ? this.removeAttribute(e7) : this.setAttribute(e7, h3), this._$Em = null;
    }
  }
  _$AK(t5, s4) {
    const i7 = this.constructor, e7 = i7._$Eh.get(t5);
    if (void 0 !== e7 && this._$Em !== e7) {
      const t6 = i7.getPropertyOptions(e7), h3 = "function" == typeof t6.converter ? { fromAttribute: t6.converter } : void 0 !== t6.converter?.fromAttribute ? t6.converter : u;
      this._$Em = e7;
      const r6 = h3.fromAttribute(s4, t6.type);
      this[e7] = r6 ?? this._$Ej?.get(e7) ?? r6, this._$Em = null;
    }
  }
  requestUpdate(t5, s4, i7, e7 = false, h3) {
    if (void 0 !== t5) {
      const r6 = this.constructor;
      if (false === e7 && (h3 = this[t5]), i7 ?? (i7 = r6.getPropertyOptions(t5)), !((i7.hasChanged ?? f)(h3, s4) || i7.useDefault && i7.reflect && h3 === this._$Ej?.get(t5) && !this.hasAttribute(r6._$Eu(t5, i7)))) return;
      this.C(t5, s4, i7);
    }
    false === this.isUpdatePending && (this._$ES = this._$EP());
  }
  C(t5, s4, { useDefault: i7, reflect: e7, wrapped: h3 }, r6) {
    i7 && !(this._$Ej ?? (this._$Ej = /* @__PURE__ */ new Map())).has(t5) && (this._$Ej.set(t5, r6 ?? s4 ?? this[t5]), true !== h3 || void 0 !== r6) || (this._$AL.has(t5) || (this.hasUpdated || i7 || (s4 = void 0), this._$AL.set(t5, s4)), true === e7 && this._$Em !== t5 && (this._$Eq ?? (this._$Eq = /* @__PURE__ */ new Set())).add(t5));
  }
  async _$EP() {
    this.isUpdatePending = true;
    try {
      await this._$ES;
    } catch (t6) {
      Promise.reject(t6);
    }
    const t5 = this.scheduleUpdate();
    return null != t5 && await t5, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ?? (this.renderRoot = this.createRenderRoot()), this._$Ep) {
        for (const [t7, s5] of this._$Ep) this[t7] = s5;
        this._$Ep = void 0;
      }
      const t6 = this.constructor.elementProperties;
      if (t6.size > 0) for (const [s5, i7] of t6) {
        const { wrapped: t7 } = i7, e7 = this[s5];
        true !== t7 || this._$AL.has(s5) || void 0 === e7 || this.C(s5, void 0, i7, e7);
      }
    }
    let t5 = false;
    const s4 = this._$AL;
    try {
      t5 = this.shouldUpdate(s4), t5 ? (this.willUpdate(s4), this._$EO?.forEach((t6) => t6.hostUpdate?.()), this.update(s4)) : this._$EM();
    } catch (s5) {
      throw t5 = false, this._$EM(), s5;
    }
    t5 && this._$AE(s4);
  }
  willUpdate(t5) {
  }
  _$AE(t5) {
    this._$EO?.forEach((t6) => t6.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = true, this.firstUpdated(t5)), this.updated(t5);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = false;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(t5) {
    return true;
  }
  update(t5) {
    this._$Eq && (this._$Eq = this._$Eq.forEach((t6) => this._$ET(t6, this[t6]))), this._$EM();
  }
  updated(t5) {
  }
  firstUpdated(t5) {
  }
};
y.elementStyles = [], y.shadowRootOptions = { mode: "open" }, y[d("elementProperties")] = /* @__PURE__ */ new Map(), y[d("finalized")] = /* @__PURE__ */ new Map(), p?.({ ReactiveElement: y }), (a.reactiveElementVersions ?? (a.reactiveElementVersions = [])).push("2.1.2");

// node_modules/lit-html/lit-html.js
var t2 = globalThis;
var i3 = (t5) => t5;
var s2 = t2.trustedTypes;
var e3 = s2 ? s2.createPolicy("lit-html", { createHTML: (t5) => t5 }) : void 0;
var h2 = "$lit$";
var o3 = `lit$${Math.random().toFixed(9).slice(2)}$`;
var n3 = "?" + o3;
var r3 = `<${n3}>`;
var l2 = document;
var c3 = () => l2.createComment("");
var a2 = (t5) => null === t5 || "object" != typeof t5 && "function" != typeof t5;
var u2 = Array.isArray;
var d2 = (t5) => u2(t5) || "function" == typeof t5?.[Symbol.iterator];
var f2 = "[ 	\n\f\r]";
var v = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g;
var _ = /-->/g;
var m = />/g;
var p2 = RegExp(`>|${f2}(?:([^\\s"'>=/]+)(${f2}*=${f2}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g");
var g = /'/g;
var $ = /"/g;
var y2 = /^(?:script|style|textarea|title)$/i;
var x = (t5) => (i7, ...s4) => ({ _$litType$: t5, strings: i7, values: s4 });
var b2 = x(1);
var w = x(2);
var T = x(3);
var E = /* @__PURE__ */ Symbol.for("lit-noChange");
var A = /* @__PURE__ */ Symbol.for("lit-nothing");
var C = /* @__PURE__ */ new WeakMap();
var P = l2.createTreeWalker(l2, 129);
function V(t5, i7) {
  if (!u2(t5) || !t5.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return void 0 !== e3 ? e3.createHTML(i7) : i7;
}
var N = (t5, i7) => {
  const s4 = t5.length - 1, e7 = [];
  let n5, l3 = 2 === i7 ? "<svg>" : 3 === i7 ? "<math>" : "", c4 = v;
  for (let i8 = 0; i8 < s4; i8++) {
    const s5 = t5[i8];
    let a3, u3, d3 = -1, f3 = 0;
    for (; f3 < s5.length && (c4.lastIndex = f3, u3 = c4.exec(s5), null !== u3); ) f3 = c4.lastIndex, c4 === v ? "!--" === u3[1] ? c4 = _ : void 0 !== u3[1] ? c4 = m : void 0 !== u3[2] ? (y2.test(u3[2]) && (n5 = RegExp("</" + u3[2], "g")), c4 = p2) : void 0 !== u3[3] && (c4 = p2) : c4 === p2 ? ">" === u3[0] ? (c4 = n5 ?? v, d3 = -1) : void 0 === u3[1] ? d3 = -2 : (d3 = c4.lastIndex - u3[2].length, a3 = u3[1], c4 = void 0 === u3[3] ? p2 : '"' === u3[3] ? $ : g) : c4 === $ || c4 === g ? c4 = p2 : c4 === _ || c4 === m ? c4 = v : (c4 = p2, n5 = void 0);
    const x2 = c4 === p2 && t5[i8 + 1].startsWith("/>") ? " " : "";
    l3 += c4 === v ? s5 + r3 : d3 >= 0 ? (e7.push(a3), s5.slice(0, d3) + h2 + s5.slice(d3) + o3 + x2) : s5 + o3 + (-2 === d3 ? i8 : x2);
  }
  return [V(t5, l3 + (t5[s4] || "<?>") + (2 === i7 ? "</svg>" : 3 === i7 ? "</math>" : "")), e7];
};
var S2 = class _S {
  constructor({ strings: t5, _$litType$: i7 }, e7) {
    let r6;
    this.parts = [];
    let l3 = 0, a3 = 0;
    const u3 = t5.length - 1, d3 = this.parts, [f3, v2] = N(t5, i7);
    if (this.el = _S.createElement(f3, e7), P.currentNode = this.el.content, 2 === i7 || 3 === i7) {
      const t6 = this.el.content.firstChild;
      t6.replaceWith(...t6.childNodes);
    }
    for (; null !== (r6 = P.nextNode()) && d3.length < u3; ) {
      if (1 === r6.nodeType) {
        if (r6.hasAttributes()) for (const t6 of r6.getAttributeNames()) if (t6.endsWith(h2)) {
          const i8 = v2[a3++], s4 = r6.getAttribute(t6).split(o3), e8 = /([.?@])?(.*)/.exec(i8);
          d3.push({ type: 1, index: l3, name: e8[2], strings: s4, ctor: "." === e8[1] ? I : "?" === e8[1] ? L : "@" === e8[1] ? z : H }), r6.removeAttribute(t6);
        } else t6.startsWith(o3) && (d3.push({ type: 6, index: l3 }), r6.removeAttribute(t6));
        if (y2.test(r6.tagName)) {
          const t6 = r6.textContent.split(o3), i8 = t6.length - 1;
          if (i8 > 0) {
            r6.textContent = s2 ? s2.emptyScript : "";
            for (let s4 = 0; s4 < i8; s4++) r6.append(t6[s4], c3()), P.nextNode(), d3.push({ type: 2, index: ++l3 });
            r6.append(t6[i8], c3());
          }
        }
      } else if (8 === r6.nodeType) if (r6.data === n3) d3.push({ type: 2, index: l3 });
      else {
        let t6 = -1;
        for (; -1 !== (t6 = r6.data.indexOf(o3, t6 + 1)); ) d3.push({ type: 7, index: l3 }), t6 += o3.length - 1;
      }
      l3++;
    }
  }
  static createElement(t5, i7) {
    const s4 = l2.createElement("template");
    return s4.innerHTML = t5, s4;
  }
};
function M(t5, i7, s4 = t5, e7) {
  if (i7 === E) return i7;
  let h3 = void 0 !== e7 ? s4._$Co?.[e7] : s4._$Cl;
  const o6 = a2(i7) ? void 0 : i7._$litDirective$;
  return h3?.constructor !== o6 && (h3?._$AO?.(false), void 0 === o6 ? h3 = void 0 : (h3 = new o6(t5), h3._$AT(t5, s4, e7)), void 0 !== e7 ? (s4._$Co ?? (s4._$Co = []))[e7] = h3 : s4._$Cl = h3), void 0 !== h3 && (i7 = M(t5, h3._$AS(t5, i7.values), h3, e7)), i7;
}
var R = class {
  constructor(t5, i7) {
    this._$AV = [], this._$AN = void 0, this._$AD = t5, this._$AM = i7;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t5) {
    const { el: { content: i7 }, parts: s4 } = this._$AD, e7 = (t5?.creationScope ?? l2).importNode(i7, true);
    P.currentNode = e7;
    let h3 = P.nextNode(), o6 = 0, n5 = 0, r6 = s4[0];
    for (; void 0 !== r6; ) {
      if (o6 === r6.index) {
        let i8;
        2 === r6.type ? i8 = new k(h3, h3.nextSibling, this, t5) : 1 === r6.type ? i8 = new r6.ctor(h3, r6.name, r6.strings, this, t5) : 6 === r6.type && (i8 = new Z(h3, this, t5)), this._$AV.push(i8), r6 = s4[++n5];
      }
      o6 !== r6?.index && (h3 = P.nextNode(), o6++);
    }
    return P.currentNode = l2, e7;
  }
  p(t5) {
    let i7 = 0;
    for (const s4 of this._$AV) void 0 !== s4 && (void 0 !== s4.strings ? (s4._$AI(t5, s4, i7), i7 += s4.strings.length - 2) : s4._$AI(t5[i7])), i7++;
  }
};
var k = class _k {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t5, i7, s4, e7) {
    this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = t5, this._$AB = i7, this._$AM = s4, this.options = e7, this._$Cv = e7?.isConnected ?? true;
  }
  get parentNode() {
    let t5 = this._$AA.parentNode;
    const i7 = this._$AM;
    return void 0 !== i7 && 11 === t5?.nodeType && (t5 = i7.parentNode), t5;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t5, i7 = this) {
    t5 = M(this, t5, i7), a2(t5) ? t5 === A || null == t5 || "" === t5 ? (this._$AH !== A && this._$AR(), this._$AH = A) : t5 !== this._$AH && t5 !== E && this._(t5) : void 0 !== t5._$litType$ ? this.$(t5) : void 0 !== t5.nodeType ? this.T(t5) : d2(t5) ? this.k(t5) : this._(t5);
  }
  O(t5) {
    return this._$AA.parentNode.insertBefore(t5, this._$AB);
  }
  T(t5) {
    this._$AH !== t5 && (this._$AR(), this._$AH = this.O(t5));
  }
  _(t5) {
    this._$AH !== A && a2(this._$AH) ? this._$AA.nextSibling.data = t5 : this.T(l2.createTextNode(t5)), this._$AH = t5;
  }
  $(t5) {
    const { values: i7, _$litType$: s4 } = t5, e7 = "number" == typeof s4 ? this._$AC(t5) : (void 0 === s4.el && (s4.el = S2.createElement(V(s4.h, s4.h[0]), this.options)), s4);
    if (this._$AH?._$AD === e7) this._$AH.p(i7);
    else {
      const t6 = new R(e7, this), s5 = t6.u(this.options);
      t6.p(i7), this.T(s5), this._$AH = t6;
    }
  }
  _$AC(t5) {
    let i7 = C.get(t5.strings);
    return void 0 === i7 && C.set(t5.strings, i7 = new S2(t5)), i7;
  }
  k(t5) {
    u2(this._$AH) || (this._$AH = [], this._$AR());
    const i7 = this._$AH;
    let s4, e7 = 0;
    for (const h3 of t5) e7 === i7.length ? i7.push(s4 = new _k(this.O(c3()), this.O(c3()), this, this.options)) : s4 = i7[e7], s4._$AI(h3), e7++;
    e7 < i7.length && (this._$AR(s4 && s4._$AB.nextSibling, e7), i7.length = e7);
  }
  _$AR(t5 = this._$AA.nextSibling, s4) {
    for (this._$AP?.(false, true, s4); t5 !== this._$AB; ) {
      const s5 = i3(t5).nextSibling;
      i3(t5).remove(), t5 = s5;
    }
  }
  setConnected(t5) {
    void 0 === this._$AM && (this._$Cv = t5, this._$AP?.(t5));
  }
};
var H = class {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t5, i7, s4, e7, h3) {
    this.type = 1, this._$AH = A, this._$AN = void 0, this.element = t5, this.name = i7, this._$AM = e7, this.options = h3, s4.length > 2 || "" !== s4[0] || "" !== s4[1] ? (this._$AH = Array(s4.length - 1).fill(new String()), this.strings = s4) : this._$AH = A;
  }
  _$AI(t5, i7 = this, s4, e7) {
    const h3 = this.strings;
    let o6 = false;
    if (void 0 === h3) t5 = M(this, t5, i7, 0), o6 = !a2(t5) || t5 !== this._$AH && t5 !== E, o6 && (this._$AH = t5);
    else {
      const e8 = t5;
      let n5, r6;
      for (t5 = h3[0], n5 = 0; n5 < h3.length - 1; n5++) r6 = M(this, e8[s4 + n5], i7, n5), r6 === E && (r6 = this._$AH[n5]), o6 || (o6 = !a2(r6) || r6 !== this._$AH[n5]), r6 === A ? t5 = A : t5 !== A && (t5 += (r6 ?? "") + h3[n5 + 1]), this._$AH[n5] = r6;
    }
    o6 && !e7 && this.j(t5);
  }
  j(t5) {
    t5 === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t5 ?? "");
  }
};
var I = class extends H {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t5) {
    this.element[this.name] = t5 === A ? void 0 : t5;
  }
};
var L = class extends H {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t5) {
    this.element.toggleAttribute(this.name, !!t5 && t5 !== A);
  }
};
var z = class extends H {
  constructor(t5, i7, s4, e7, h3) {
    super(t5, i7, s4, e7, h3), this.type = 5;
  }
  _$AI(t5, i7 = this) {
    if ((t5 = M(this, t5, i7, 0) ?? A) === E) return;
    const s4 = this._$AH, e7 = t5 === A && s4 !== A || t5.capture !== s4.capture || t5.once !== s4.once || t5.passive !== s4.passive, h3 = t5 !== A && (s4 === A || e7);
    e7 && this.element.removeEventListener(this.name, this, s4), h3 && this.element.addEventListener(this.name, this, t5), this._$AH = t5;
  }
  handleEvent(t5) {
    "function" == typeof this._$AH ? this._$AH.call(this.options?.host ?? this.element, t5) : this._$AH.handleEvent(t5);
  }
};
var Z = class {
  constructor(t5, i7, s4) {
    this.element = t5, this.type = 6, this._$AN = void 0, this._$AM = i7, this.options = s4;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t5) {
    M(this, t5);
  }
};
var j = { M: h2, P: o3, A: n3, C: 1, L: N, R, D: d2, V: M, I: k, H, N: L, U: z, B: I, F: Z };
var B = t2.litHtmlPolyfillSupport;
B?.(S2, k), (t2.litHtmlVersions ?? (t2.litHtmlVersions = [])).push("3.3.3");
var D = (t5, i7, s4) => {
  const e7 = s4?.renderBefore ?? i7;
  let h3 = e7._$litPart$;
  if (void 0 === h3) {
    const t6 = s4?.renderBefore ?? null;
    e7._$litPart$ = h3 = new k(i7.insertBefore(c3(), t6), t6, void 0, s4 ?? {});
  }
  return h3._$AI(t5), h3;
};

// node_modules/lit-element/lit-element.js
var s3 = globalThis;
var i4 = class extends y {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    var _a;
    const t5 = super.createRenderRoot();
    return (_a = this.renderOptions).renderBefore ?? (_a.renderBefore = t5.firstChild), t5;
  }
  update(t5) {
    const r6 = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t5), this._$Do = D(r6, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(true);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(false);
  }
  render() {
    return E;
  }
};
i4._$litElement$ = true, i4["finalized"] = true, s3.litElementHydrateSupport?.({ LitElement: i4 });
var o4 = s3.litElementPolyfillSupport;
o4?.({ LitElement: i4 });
(s3.litElementVersions ?? (s3.litElementVersions = [])).push("4.2.2");

// node_modules/@lit/reactive-element/decorators/property.js
var o5 = { attribute: true, type: String, converter: u, reflect: false, hasChanged: f };
var r4 = (t5 = o5, e7, r6) => {
  const { kind: n5, metadata: i7 } = r6;
  let s4 = globalThis.litPropertyMetadata.get(i7);
  if (void 0 === s4 && globalThis.litPropertyMetadata.set(i7, s4 = /* @__PURE__ */ new Map()), "setter" === n5 && ((t5 = Object.create(t5)).wrapped = true), s4.set(r6.name, t5), "accessor" === n5) {
    const { name: o6 } = r6;
    return { set(r7) {
      const n6 = e7.get.call(this);
      e7.set.call(this, r7), this.requestUpdate(o6, n6, t5, true, r7);
    }, init(e8) {
      return void 0 !== e8 && this.C(o6, void 0, t5, e8), e8;
    } };
  }
  if ("setter" === n5) {
    const { name: o6 } = r6;
    return function(r7) {
      const n6 = this[o6];
      e7.call(this, r7), this.requestUpdate(o6, n6, t5, true, r7);
    };
  }
  throw Error("Unsupported decorator location: " + n5);
};
function n4(t5) {
  return (e7, o6) => "object" == typeof o6 ? r4(t5, e7, o6) : ((t6, e8, o7) => {
    const r6 = e8.hasOwnProperty(o7);
    return e8.constructor.createProperty(o7, t6), r6 ? Object.getOwnPropertyDescriptor(e8, o7) : void 0;
  })(t5, e7, o6);
}

// node_modules/@lit/reactive-element/decorators/state.js
function r5(r6) {
  return n4({ ...r6, state: true, attribute: false });
}

// node_modules/lit-html/directive.js
var t3 = { ATTRIBUTE: 1, CHILD: 2, PROPERTY: 3, BOOLEAN_ATTRIBUTE: 4, EVENT: 5, ELEMENT: 6 };
var e5 = (t5) => (...e7) => ({ _$litDirective$: t5, values: e7 });
var i5 = class {
  constructor(t5) {
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AT(t5, e7, i7) {
    this._$Ct = t5, this._$AM = e7, this._$Ci = i7;
  }
  _$AS(t5, e7) {
    return this.update(t5, e7);
  }
  update(t5, e7) {
    return this.render(...e7);
  }
};

// node_modules/lit-html/directives/class-map.js
var e6 = e5(class extends i5 {
  constructor(t5) {
    if (super(t5), t5.type !== t3.ATTRIBUTE || "class" !== t5.name || t5.strings?.length > 2) throw Error("`classMap()` can only be used in the `class` attribute and must be the only part in the attribute.");
  }
  render(t5) {
    return " " + Object.keys(t5).filter((s4) => t5[s4]).join(" ") + " ";
  }
  update(s4, [i7]) {
    if (void 0 === this.st) {
      this.st = /* @__PURE__ */ new Set(), void 0 !== s4.strings && (this.nt = new Set(s4.strings.join(" ").split(/\s/).filter((t5) => "" !== t5)));
      for (const t5 in i7) i7[t5] && !this.nt?.has(t5) && this.st.add(t5);
      return this.render(i7);
    }
    const r6 = s4.element.classList;
    for (const t5 of this.st) t5 in i7 || (r6.remove(t5), this.st.delete(t5));
    for (const t5 in i7) {
      const s5 = !!i7[t5];
      s5 === this.st.has(t5) || this.nt?.has(t5) || (s5 ? (r6.add(t5), this.st.add(t5)) : (r6.remove(t5), this.st.delete(t5)));
    }
    return E;
  }
});

// node_modules/lit-html/directive-helpers.js
var { I: t4 } = j;
var m2 = {};
var p3 = (o6, t5 = m2) => o6._$AH = t5;

// node_modules/lit-html/directives/keyed.js
var i6 = e5(class extends i5 {
  constructor() {
    super(...arguments), this.key = A;
  }
  render(r6, t5) {
    return this.key = r6, t5;
  }
  update(r6, [t5, e7]) {
    return t5 !== this.key && (p3(r6), this.key = t5), e7;
  }
});

// src/localize/languages/en.json
var en_default = {
  common: {
    name: "Rotating card",
    description: "Shows its cards one at a time in the same space, changing them on a timer or by swiping",
    empty: "Add the cards to rotate in the card's settings",
    card_of: "Card {n} of {count}",
    seconds_left: "{n} s",
    invalid_cards: "cards must be a list of cards",
    invalid_card: "Card {n} needs a type",
    invalid_number: "{name} must be a number of at least {least}",
    invalid_choice: "{name} must be one of {options}"
  },
  editor: {
    rotation: "Rotation",
    auto_rotate: "Change cards automatically",
    interval: "Interval",
    transition_section: "Transition",
    effect: "Style",
    effect_fade: "Fade",
    effect_slide: "Slide",
    effect_none: "None",
    transition_time: "Duration",
    slide_direction: "Slide direction",
    slide_direction_left: "Left",
    slide_direction_right: "Right",
    slide_direction_up: "Up",
    slide_direction_down: "Down",
    hidden_cards: "Hidden cards",
    hidden_cards_live: "Live",
    hidden_cards_frozen: "Frozen",
    hidden_cards_helper: "Frozen cards update only when they are shown, which saves the device's resources",
    indicator_section: "Indicator",
    indicator: "Style",
    indicator_dots: "Dots",
    indicator_timeline: "Timeline",
    indicator_none: "None",
    indicator_position: "Position",
    indicator_position_bottom: "Bottom",
    indicator_position_top: "Top",
    indicator_placement: "Placement",
    indicator_placement_inside: "Inside the card",
    indicator_placement_outside: "Outside the card",
    countdown_section: "Countdown",
    countdown: "Show the seconds until the next card",
    countdown_position: "Position",
    countdown_position_bottom: "Bottom",
    countdown_position_top: "Top",
    countdown_placement: "Placement",
    countdown_placement_inside: "Inside the card",
    countdown_placement_outside: "Outside the card",
    swipe_section: "Swiping",
    swipe: "Change cards by swiping",
    swipe_helper: "A swipe that starts on a part of a card that scrolls or pans sideways is left to the card itself",
    swipe_area: "Swipe area",
    swipe_area_all: "Whole card",
    swipe_area_top_half: "Top half",
    swipe_area_bottom_half: "Bottom half",
    swipe_area_top_third: "Top third",
    swipe_area_middle_third: "Middle third",
    swipe_area_bottom_third: "Bottom third",
    resume_after: "Resume rotating after",
    resume_after_helper: "After a swipe or a tap on a dot",
    card_interval: "Interval for this card",
    card_interval_helper: "Leave empty to use the shared interval"
  }
};

// src/localize/languages/fi.json
var fi_default = {
  common: {
    name: "Vuorotteleva kortti",
    description: "N\xE4ytt\xE4\xE4 korttinsa yksi kerrallaan samassa tilassa ja vaihtaa niit\xE4 ajastetusti tai k\xE4sin pyyhk\xE4isem\xE4ll\xE4",
    empty: "Lis\xE4\xE4 vuoroteltavat kortit kortin asetuksista",
    card_of: "Kortti {n}/{count}",
    seconds_left: "{n} s",
    invalid_cards: "Asetuksen cards on oltava luettelo kortteja",
    invalid_card: "Kortilla {n} on oltava tyyppi",
    invalid_number: "Asetuksen {name} on oltava luku, v\xE4hint\xE4\xE4n {least}",
    invalid_choice: "Asetuksen {name} sallitut arvot ovat {options}"
  },
  editor: {
    rotation: "Vuorottelu",
    auto_rotate: "Vaihda kortteja automaattisesti",
    interval: "Vaihtov\xE4li",
    transition_section: "Siirtym\xE4",
    effect: "Tyyli",
    effect_fade: "H\xE4ivytys",
    effect_slide: "Liuku",
    effect_none: "Ei siirtym\xE4\xE4",
    transition_time: "Kesto",
    slide_direction: "Liukusuunta",
    slide_direction_left: "Vasemmalle",
    slide_direction_right: "Oikealle",
    slide_direction_up: "Yl\xF6s",
    slide_direction_down: "Alas",
    hidden_cards: "Piilossa olevat kortit",
    hidden_cards_live: "P\xE4ivittyv\xE4t",
    hidden_cards_frozen: "J\xE4\xE4dytetyt",
    hidden_cards_helper: "J\xE4\xE4dytetyt kortit p\xE4ivittyv\xE4t vasta n\xE4kyviin tullessaan, mik\xE4 s\xE4\xE4st\xE4\xE4 laitteen resursseja",
    indicator_section: "Ilmaisin",
    indicator: "Tyyli",
    indicator_dots: "Pisteet",
    indicator_timeline: "Aikajana",
    indicator_none: "Ei ilmaisinta",
    indicator_position: "Sijainti",
    indicator_position_bottom: "Alhaalla",
    indicator_position_top: "Ylh\xE4\xE4ll\xE4",
    indicator_placement: "Paikka",
    indicator_placement_inside: "Kortin p\xE4\xE4ll\xE4",
    indicator_placement_outside: "Kortin ulkopuolella",
    countdown_section: "L\xE4ht\xF6laskenta",
    countdown: "N\xE4yt\xE4 sekunnit seuraavaan korttiin",
    countdown_position: "Sijainti",
    countdown_position_bottom: "Alhaalla",
    countdown_position_top: "Ylh\xE4\xE4ll\xE4",
    countdown_placement: "Paikka",
    countdown_placement_inside: "Kortin p\xE4\xE4ll\xE4",
    countdown_placement_outside: "Kortin ulkopuolella",
    swipe_section: "Pyyhk\xE4isy",
    swipe: "Vaihda kortteja pyyhk\xE4isem\xE4ll\xE4",
    swipe_helper: "Pyyhk\xE4isy, joka alkaa sivuttain vieriv\xE4st\xE4 tai liikkuvasta kortin osasta, j\xE4tet\xE4\xE4n kortille itselleen",
    swipe_area: "Pyyhk\xE4isyalue",
    swipe_area_all: "Koko kortti",
    swipe_area_top_half: "Yl\xE4puolisko",
    swipe_area_bottom_half: "Alapuolisko",
    swipe_area_top_third: "Ylin kolmannes",
    swipe_area_middle_third: "Keskimm\xE4inen kolmannes",
    swipe_area_bottom_third: "Alin kolmannes",
    resume_after: "Jatka vuorottelua",
    resume_after_helper: "Pyyhk\xE4isyn tai pisteen napauttamisen j\xE4lkeen",
    card_interval: "T\xE4m\xE4n kortin vaihtov\xE4li",
    card_interval_helper: "Tyhj\xE4n\xE4 k\xE4ytet\xE4\xE4n yhteist\xE4 vaihtov\xE4li\xE4"
  }
};

// src/localize/localize.ts
var FILES = { "./languages/en.json": en_default, "./languages/fi.json": fi_default };
var LANGUAGES = Object.fromEntries(
  Object.entries(FILES).map(([path, table]) => [path.replace(/^.*\/|\.json$/g, "").toLowerCase(), table])
);
var LANGUAGE_CODES = Object.keys(LANGUAGES).sort();
function translate(language, key) {
  for (const code of languageCodes(language)) {
    const text = read(LANGUAGES[code], key);
    if (text !== void 0) {
      return text;
    }
  }
  return read(LANGUAGES.en, key) ?? key;
}
function languageCodes(language) {
  const tag = (language ?? "en").trim().toLowerCase().replace(/_/g, "-");
  const base = tag.split("-")[0];
  return tag === base ? [base] : [tag, base];
}
function read(table, key) {
  let value = table;
  for (const part of key.split(".")) {
    if (value === null || typeof value !== "object") {
      return void 0;
    }
    value = value[part];
  }
  return typeof value === "string" ? value : void 0;
}
function browserLanguage() {
  return document.documentElement.lang || navigator.language || "en";
}

// src/config.ts
var EFFECTS = ["fade", "slide", "none"];
var DIRECTIONS = ["left", "right", "up", "down"];
var INDICATORS = ["dots", "timeline", "none"];
var POSITIONS = ["bottom", "top"];
var PLACEMENTS = ["inside", "outside"];
var HIDDEN_CARDS = ["live", "frozen"];
var SWIPE_AREAS = ["all", "top_half", "bottom_half", "top_third", "middle_third", "bottom_third"];
var DEFAULT_INTERVAL = 10;
var DEFAULT_RESUME_AFTER = 30;
var DEFAULT_TRANSITION_TIME = 0.5;
var MIN_TRANSITION_TIME = 0.1;
var MIN_INTERVAL = 1;
function refuse(key, values = {}) {
  throw new Error(translate(browserLanguage(), `common.${key}`).replace(/\{(\w+)\}/g, (_2, name) => values[name] ?? ""));
}
function settings(config) {
  if (!config || !Array.isArray(config.cards)) {
    refuse("invalid_cards");
  }
  config.cards.forEach((card, index) => {
    if (!card || typeof card !== "object" || typeof card.type !== "string") {
      refuse("invalid_card", { n: String(index + 1) });
    }
  });
  return {
    cards: config.cards,
    autoRotate: config.auto_rotate !== false,
    interval: atLeast(config.interval, "interval", DEFAULT_INTERVAL, MIN_INTERVAL),
    effect: choice(config.effect, "effect", EFFECTS, "fade"),
    transitionTime: atLeast(config.transition_time, "transition_time", DEFAULT_TRANSITION_TIME, MIN_TRANSITION_TIME),
    direction: choice(config.slide_direction, "slide_direction", DIRECTIONS, "left"),
    indicator: choice(config.indicator, "indicator", INDICATORS, "dots"),
    position: choice(config.indicator_position, "indicator_position", POSITIONS, "bottom"),
    placement: choice(config.indicator_placement, "indicator_placement", PLACEMENTS, "inside"),
    countdown: config.countdown === true,
    countdownPosition: choice(config.countdown_position, "countdown_position", POSITIONS, "bottom"),
    countdownPlacement: choice(config.countdown_placement, "countdown_placement", PLACEMENTS, "inside"),
    hiddenCards: choice(config.hidden_cards, "hidden_cards", HIDDEN_CARDS, "live"),
    swipe: config.swipe === true,
    swipeArea: choice(config.swipe_area, "swipe_area", SWIPE_AREAS, "all"),
    resumeAfter: atLeast(config.resume_after, "resume_after", DEFAULT_RESUME_AFTER, 0),
    height: config.height === void 0 ? void 0 : atLeast(config.height, "height", 0, 1)
  };
}
function cardInterval(card, shared) {
  const own = card.view_layout?.interval;
  return typeof own === "number" && Number.isFinite(own) ? Math.max(MIN_INTERVAL, own) : shared;
}
function atLeast(value, name, fallback, least) {
  if (value === void 0 || value === null) {
    return fallback;
  }
  if (typeof value !== "number" || !Number.isFinite(value) || value < least) {
    refuse("invalid_number", { name, least: String(least) });
  }
  return value;
}
function choice(value, name, options, fallback) {
  if (value === void 0 || value === null) {
    return fallback;
  }
  if (!options.includes(value)) {
    refuse("invalid_choice", { name, options: options.join(", ") });
  }
  return value;
}

// src/editor-parts.ts
function helperOf(text, name, title = "") {
  const key = `editor.${name}_helper`;
  const helper = text(key);
  return helper === key ? void 0 : helper.replace("{title}", () => title);
}
function dropdown(name, values, text) {
  return {
    name,
    required: true,
    selector: { select: { mode: "dropdown", options: values.map((value) => ({ value, label: text(`editor.${name}_${value}`) })) } }
  };
}

// src/editor.ts
var EDITOR_SELECT_EVENT = "rotating-card-editor-select";
var DEFAULTS = {
  auto_rotate: true,
  interval: DEFAULT_INTERVAL,
  effect: "fade",
  transition_time: DEFAULT_TRANSITION_TIME,
  slide_direction: "left",
  hidden_cards: "live",
  indicator: "dots",
  indicator_position: "bottom",
  indicator_placement: "inside",
  countdown: false,
  countdown_position: "bottom",
  countdown_placement: "inside",
  swipe: false,
  swipe_area: "all",
  resume_after: DEFAULT_RESUME_AFTER
};
function schema(viewer, data) {
  const text = (key) => translate(viewer, key);
  const select = (name, values) => dropdown(name, values, text);
  const seconds = (name, min) => ({
    name,
    required: true,
    selector: { number: { min, step: 1, mode: "box", unit_of_measurement: "s" } }
  });
  return [
    {
      type: "expandable",
      name: "rotation",
      flatten: true,
      expanded: true,
      schema: [
        { name: "auto_rotate", selector: { boolean: {} } },
        ...data.auto_rotate !== false ? [seconds("interval", MIN_INTERVAL)] : [],
        select("hidden_cards", HIDDEN_CARDS)
      ]
    },
    // Without automatic changes, only a tapped dot or an arrow key uses the transition, as a drag always slides.
    ...data.auto_rotate !== false || data.swipe ? [
      {
        type: "expandable",
        name: "transition_section",
        flatten: true,
        schema: [
          select("effect", EFFECTS),
          ...data.effect !== "none" ? [
            {
              name: "transition_time",
              required: true,
              selector: {
                number: { min: MIN_TRANSITION_TIME, step: 0.1, mode: "box", unit_of_measurement: "s" }
              }
            }
          ] : [],
          ...data.effect === "slide" ? [select("slide_direction", DIRECTIONS)] : []
        ]
      }
    ] : [],
    {
      type: "expandable",
      name: "indicator_section",
      flatten: true,
      schema: [
        select("indicator", INDICATORS),
        ...data.indicator === "dots" || data.indicator === "timeline" && data.auto_rotate !== false ? [select("indicator_position", POSITIONS), select("indicator_placement", PLACEMENTS)] : []
      ]
    },
    ...data.auto_rotate !== false ? [
      {
        type: "expandable",
        name: "countdown_section",
        flatten: true,
        schema: [
          { name: "countdown", selector: { boolean: {} } },
          ...data.countdown ? [select("countdown_position", POSITIONS), select("countdown_placement", PLACEMENTS)] : []
        ]
      }
    ] : [],
    {
      type: "expandable",
      name: "swipe_section",
      flatten: true,
      schema: [
        { name: "swipe", selector: { boolean: {} } },
        ...data.swipe ? [select("swipe_area", SWIPE_AREAS)] : [],
        ...data.swipe && data.auto_rotate !== false ? [seconds("resume_after", 0)] : []
      ]
    }
  ];
}
function configFromForm(config, values) {
  const next = { type: config.type };
  for (const [key, value] of Object.entries({ ...config, ...values })) {
    if (key === "type" || key === "cards" || value === void 0 || value === "" || DEFAULTS[key] === value) {
      continue;
    }
    next[key] = value;
  }
  next.cards = config.cards;
  return next;
}
function withCardInterval(card, interval) {
  const layout = { ...card.view_layout ?? {} };
  if (typeof interval === "number" && Number.isFinite(interval)) {
    layout.interval = interval;
  } else {
    delete layout.interval;
  }
  const next = { ...card, view_layout: layout };
  if (!Object.keys(layout).length) {
    delete next.view_layout;
  }
  return next;
}
var RotatingCardEditor = class extends i4 {
  constructor() {
    super(...arguments);
    this._selected = 0;
    this._guiMode = true;
    this._guiModeAvailable = true;
    /** Keys for the card editors, so one is created anew when the cards move under it. */
    this._keys = /* @__PURE__ */ new Map();
  }
  setConfig(config) {
    this._config = { ...config, cards: Array.isArray(config.cards) ? config.cards : [] };
  }
  get _viewer() {
    return this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage();
  }
  render() {
    if (!this.hass || !this._config) {
      return A;
    }
    const viewer = this._viewer;
    const data = { ...DEFAULTS, ...this._config };
    const cards = this._config.cards;
    const selected = this._selected;
    const localize = (key) => this.hass.localize(`ui.panel.lovelace.editor.edit_card.${key}`);
    return b2`
            <ha-form
                .hass=${this.hass}
                .data=${data}
                .schema=${schema(viewer, data)}
                .computeLabel=${(entry) => translate(viewer, `editor.${entry.name}`)}
                .computeHelper=${(entry) => helperOf((key) => translate(viewer, key), entry.name)}
                @value-changed=${this._formChanged}
            ></ha-form>
            <div class="toolbar">
                <ha-tab-group @wa-tab-show=${this._tabChosen}>
                    ${cards.map(
      (_card, index) => b2`<ha-tab-group-tab slot="nav" .panel=${String(index)} .active=${index === selected}
                                >${index + 1}</ha-tab-group-tab
                            >`
    )}
                </ha-tab-group>
                <ha-icon-button .label=${localize("add")} @click=${this._addCard}><ha-icon icon="mdi:plus"></ha-icon></ha-icon-button>
            </div>
            <div class="editor">
                ${selected < cards.length ? b2`
                              <div class="options">
                                  <ha-icon-button
                                      class="mode"
                                      .label=${localize(this._guiMode ? "show_code_editor" : "show_visual_editor")}
                                      .disabled=${!this._guiModeAvailable}
                                      @click=${this._toggleMode}
                                  >
                                      <ha-icon icon=${this._guiMode ? "mdi:code-braces" : "mdi:list-box-outline"}></ha-icon>
                                  </ha-icon-button>
                                  <ha-icon-button
                                      .label=${localize("move_before")}
                                      .disabled=${selected === 0}
                                      @click=${() => this._move(-1)}
                                  >
                                      <ha-icon icon="mdi:arrow-left"></ha-icon>
                                  </ha-icon-button>
                                  <ha-icon-button
                                      .label=${localize("move_after")}
                                      .disabled=${selected === cards.length - 1}
                                      @click=${() => this._move(1)}
                                  >
                                      <ha-icon icon="mdi:arrow-right"></ha-icon>
                                  </ha-icon-button>
                                  <ha-icon-button .label=${localize("delete")} @click=${this._deleteCard}>
                                      <ha-icon icon="mdi:delete"></ha-icon>
                                  </ha-icon-button>
                              </div>
                              ${this._config.auto_rotate === false ? A : b2`<ha-form
                                            class="card-interval"
                                            .hass=${this.hass}
                                            .data=${{ interval: cards[selected].view_layout?.interval }}
                                            .schema=${[{ name: "interval", selector: { number: { min: MIN_INTERVAL, step: 1, mode: "box", unit_of_measurement: "s" } } }]}
                                            .computeLabel=${() => translate(viewer, "editor.card_interval")}
                                            .computeHelper=${() => translate(viewer, "editor.card_interval_helper")}
                                            @value-changed=${this._cardIntervalChanged}
                                        ></ha-form>`}
                              ${i6(
      this._key(selected),
      b2`<hui-card-element-editor
                                      .hass=${this.hass}
                                      .lovelace=${this.lovelace}
                                      .value=${cards[selected]}
                                      @config-changed=${this._cardChanged}
                                      @GUImode-changed=${this._guiModeChanged}
                                  ></hui-card-element-editor>`
    )}
                          ` : b2`<hui-card-picker
                              .hass=${this.hass}
                              .lovelace=${this.lovelace}
                              @config-changed=${this._cardPicked}
                          ></hui-card-picker>`}
            </div>
        `;
  }
  updated(changed) {
    if (changed.has("_selected") || changed.has("_config")) {
      window.dispatchEvent(
        new CustomEvent(EDITOR_SELECT_EVENT, {
          detail: {
            cards: this._config?.cards ?? [],
            index: this._selected < (this._config?.cards.length ?? 0) ? this._selected : -1
          }
        })
      );
    }
  }
  _key(index) {
    const key = `${index}-${this._config.cards.length}`;
    if (!this._keys.has(key)) {
      this._keys.set(key, Math.random().toString());
    }
    return this._keys.get(key);
  }
  _emit(config) {
    this._config = config;
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }
  _withCards(cards) {
    return { ...this._config, cards };
  }
  _formChanged(event) {
    event.stopPropagation();
    this._emit(configFromForm(this._config, event.detail.value));
  }
  _tabChosen(event) {
    this._guiMode = true;
    this._guiModeAvailable = true;
    this._selected = Number.parseInt(event.detail.name, 10);
  }
  _addCard() {
    this._selected = this._config.cards.length;
  }
  _cardPicked(event) {
    event.stopPropagation();
    this._keys.clear();
    this._emit(this._withCards([...this._config.cards, event.detail.config]));
  }
  _cardChanged(event) {
    event.stopPropagation();
    const cards = [...this._config.cards];
    cards[this._selected] = event.detail.config;
    this._guiModeAvailable = event.detail.guiModeAvailable ?? true;
    this._emit(this._withCards(cards));
  }
  _cardIntervalChanged(event) {
    event.stopPropagation();
    const cards = [...this._config.cards];
    cards[this._selected] = withCardInterval(cards[this._selected], event.detail.value.interval);
    this._emit(this._withCards(cards));
  }
  _move(step) {
    const cards = [...this._config.cards];
    const [card] = cards.splice(this._selected, 1);
    cards.splice(this._selected + step, 0, card);
    this._keys.clear();
    this._selected += step;
    this._emit(this._withCards(cards));
  }
  _deleteCard() {
    const cards = [...this._config.cards];
    cards.splice(this._selected, 1);
    this._keys.clear();
    this._selected = Math.max(0, this._selected - 1);
    this._emit(this._withCards(cards));
  }
  _guiModeChanged(event) {
    event.stopPropagation();
    this._guiMode = event.detail.guiMode;
    this._guiModeAvailable = event.detail.guiModeAvailable;
  }
  _toggleMode() {
    this.renderRoot.querySelector("hui-card-element-editor")?.toggleMode();
  }
};
RotatingCardEditor.styles = i`
        .toolbar {
            display: flex;
            align-items: center;
            margin-top: 16px;
        }
        ha-tab-group {
            flex-grow: 1;
            min-width: 0;
            --ha-tab-track-color: var(--card-background-color);
        }
        .editor {
            border: 1px solid var(--divider-color);
            padding: 12px;
        }
        @media (max-width: 450px) {
            .editor {
                margin: 0 -12px;
            }
        }
        .options {
            display: flex;
            justify-content: flex-end;
        }
        .options .mode {
            margin-inline-end: auto;
        }
        .card-interval {
            display: block;
            margin-bottom: 16px;
        }
    `;
__decorateClass([
  n4({ attribute: false })
], RotatingCardEditor.prototype, "hass", 2);
__decorateClass([
  n4({ attribute: false })
], RotatingCardEditor.prototype, "lovelace", 2);
__decorateClass([
  r5()
], RotatingCardEditor.prototype, "_config", 2);
__decorateClass([
  r5()
], RotatingCardEditor.prototype, "_selected", 2);
__decorateClass([
  r5()
], RotatingCardEditor.prototype, "_guiMode", 2);
__decorateClass([
  r5()
], RotatingCardEditor.prototype, "_guiModeAvailable", 2);
if (!customElements.get("rotating-card-editor")) {
  customElements.define("rotating-card-editor", RotatingCardEditor);
}

// src/look.ts
var PROBLEM_ICONS = {
  /** Nothing has been chosen in the card's settings yet. */
  setup: "mdi:cog-outline",
  /** What is chosen doesn't exist, or the card can't draw it. */
  missing: "mdi:help-circle-outline",
  /** It exists, but has no data right now. */
  unavailable: "mdi:cloud-off-outline"
};
var IDS_GAP_PX = 6;
var IDS_EDGE_PX = 8;
var lookMessage = /* @__PURE__ */ (() => i`
    .look-message {
        flex: none;
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        font-size: 13px;
        line-height: 18px;
        color: var(--secondary-text-color);
        --mdc-icon-size: 20px;
    }

    .look-message > ha-icon {
        flex: none;
        display: flex;
    }

    .look-message-text {
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .look-header + .look-message:not(.look-middle) {
        margin-top: 8px;
    }

    .look-message.look-middle {
        flex: 1 1 auto;
        box-sizing: border-box;
        justify-content: center;
        text-align: center;
    }

    .look-message.look-middle:not(.look-beside) {
        flex-direction: column;
        gap: 6px;
        --mdc-icon-size: 24px;
    }

    .look-plot > .look-message.look-middle {
        position: absolute;
        inset: 0;
        padding: 0 12px;
    }

    /* Beside its icon the text has one line, and the button after it stays whole. */
    .look-message.look-beside .look-message-text {
        display: flex;
        align-items: center;
        gap: 4px;
    }

    .look-message.look-beside .look-message-words {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    /* A 24 px target that leaves the line 18 px high. */
    .look-ids-button {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 24px;
        height: 24px;
        margin: -3px 0;
        padding: 0;
        border: 0;
        border-radius: 50%;
        vertical-align: middle;
        line-height: 0;
        background: none;
        color: inherit;
        cursor: pointer;
        --mdc-icon-size: 16px;
    }

    .look-ids-button ha-icon {
        display: flex;
    }

    .look-ids-button.look-pinned {
        background: color-mix(in srgb, var(--secondary-text-color) 16%, transparent);
    }

    .look-ids-button:focus-visible {
        outline: 2px solid var(--primary-color);
    }

    @media (hover: hover) {
        .look-ids-button:hover {
            background: color-mix(in srgb, var(--secondary-text-color) 16%, transparent);
        }
    }

    /* The tooltip's box, in the top layer, where no card clips it. */
    .look-ids {
        position: fixed;
        inset: auto;
        margin: 0;
        box-sizing: border-box;
        max-width: calc(100vw - 16px);
        padding: 6px 8px;
        border-radius: 8px;
        border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.25));
        background: var(--card-background-color, #fff);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
        color: var(--primary-text-color);
        font-size: 11px;
        line-height: 15px;
        text-align: start;
        overflow-wrap: anywhere;
        user-select: text;
    }
`)();
var shownIds;
function hideIds() {
  shownIds?.togglePopover(false);
}
function showIds(button) {
  const popup = button.nextElementSibling;
  popup.togglePopover(true);
  const at = button.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = popup;
  const left = Math.min(at.left + at.width / 2 - width / 2, window.innerWidth - width - IDS_EDGE_PX);
  const above = at.top - IDS_GAP_PX - height;
  popup.style.left = `${Math.max(left, IDS_EDGE_PX)}px`;
  popup.style.top = `${above >= IDS_EDGE_PX ? above : at.bottom + IDS_GAP_PX}px`;
  shownIds = popup;
  window.addEventListener("scroll", hideIds, true);
}
function enterIds(event) {
  const button = event.currentTarget;
  button.popoverTargetElement = button.nextElementSibling;
  if (event.pointerType === "mouse" && !button.classList.contains("look-pinned")) showIds(button);
}
function leaveIds(event) {
  const button = event.currentTarget;
  if (event.pointerType === "mouse" && !button.classList.contains("look-pinned")) {
    button.nextElementSibling.togglePopover(false);
  }
}
function pinIds(event) {
  event.preventDefault();
  event.stopPropagation();
  const button = event.currentTarget;
  if (button.classList.toggle("look-pinned")) showIds(button);
  else button.nextElementSibling.togglePopover(false);
}
function closingIds(event) {
  if (event.newState !== "closed") return;
  const popup = event.currentTarget;
  popup.previousElementSibling?.classList.remove("look-pinned");
  if (shownIds === popup) {
    shownIds = void 0;
    window.removeEventListener("scroll", hideIds, true);
  }
}
function idsInfo(ids) {
  return b2`<button
            class="look-ids-button"
            type="button"
            aria-label=${ids.join(", ")}
            @pointerenter=${enterIds}
            @pointerleave=${leaveIds}
            @click=${pinIds}
        >
            <ha-icon icon="mdi:information-outline"></ha-icon>
        </button>
        <div class="look-ids" popover="auto" @beforetoggle=${closingIds} @click=${(event) => event.stopPropagation()}>
            ${ids.map((id) => b2`<div>${id}</div>`)}
        </div>`;
}
function message(classes, icon, text, ids) {
  return b2`<div class="look-message ${classes}">
        <ha-icon icon=${icon}></ha-icon>
        <div class="look-message-text">
            <span class="look-message-words" title=${classes.includes("look-beside") ? text : A}>${text}</span>
            ${ids.length ? idsInfo(ids) : A}
        </div>
    </div>`;
}
function problem(kind, text, { ids = [], beside = false } = {}) {
  return message(beside ? "look-middle look-beside" : "look-middle", PROBLEM_ICONS[kind], text, ids);
}

// src/navigation.ts
var DRAG_SLOP = 8;
var COMMIT_SHARE = 0.2;
function claimsSideways(path, host) {
  for (const target of path) {
    if (target === host) {
      return false;
    }
    if (!(target instanceof Element)) {
      continue;
    }
    const style = getComputedStyle(target);
    const overflow = style.overflowX;
    if ((overflow === "auto" || overflow === "scroll") && target.scrollWidth > target.clientWidth) {
      return true;
    }
    const touch = style.touchAction;
    if (touch && touch !== "auto" && touch !== "manipulation" && !touch.includes("pan-x")) {
      return true;
    }
  }
  return false;
}
function inSwipeArea(area, y3, top, height) {
  const share = height > 0 ? (y3 - top) / height : 0;
  switch (area) {
    case "all":
      return true;
    case "top_half":
      return share < 1 / 2;
    case "bottom_half":
      return share >= 1 / 2;
    case "top_third":
      return share < 1 / 3;
    case "middle_third":
      return share >= 1 / 3 && share < 2 / 3;
    case "bottom_third":
      return share >= 2 / 3;
  }
}
function nextIndex(visible, current, step) {
  const count = visible.length;
  for (let moved = 1; moved <= count; moved++) {
    const index = ((current + step * moved) % count + count) % count;
    if (visible[index]) {
      return index;
    }
  }
  return current;
}

// src/rotating-card.ts
var CARD_VERSION = "1.0.0";
var SETTLE_MS = 250;
var TRANSITION_GRACE_MS = 2e3;
for (const [name, syntax] of [
  ["--rotating-card-progress", "<number>"],
  ["--rotating-card-seconds", "<integer>"]
]) {
  try {
    window.CSS?.registerProperty?.({ name, syntax, inherits: false, initialValue: "0" });
  } catch {
  }
}
var editorChoice;
window.addEventListener(EDITOR_SELECT_EVENT, (event) => {
  const detail = event.detail;
  editorChoice = { cards: JSON.stringify(detail.cards), index: detail.index };
});
var RotatingCard = class extends i4 {
  constructor() {
    super(...arguments);
    this.preview = false;
    this._active = 0;
    this._cycle = 0;
    this._paused = false;
    this._runs = 0;
    this._transitioning = false;
    this._cards = [];
    this._cardsJson = "";
    this._dueAt = 0;
    /** The wait after a swipe or a tap, added to the shown card's run, so the countdown and the timeline count it too. */
    this._holdMs = 0;
    this._dragged = false;
    this._onDotKey = (event) => {
      const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!step) {
        return;
      }
      event.preventDefault();
      const target = nextIndex(this._visible(), this._active, step);
      this._show(target, step, this._settings.effect);
      this._holdAfterTouch();
      this.updateComplete.then(() => this.renderRoot.querySelector(".dot.on")?.focus());
    };
    /** A key pressed in a card inside is that card's own. */
    this._onFrameKey = (event) => {
      if (event.target === event.currentTarget) {
        this._onDotKey(event);
      }
    };
    this._onPageVisibility = () => this._schedule();
    this._onCardVisibility = (event) => {
      event.stopPropagation();
      const visible = this._visible();
      if (!visible[this._active]) {
        const target = nextIndex(visible, this._active, 1);
        this._finishSlide();
        this._cards[target].hass = this.hass;
        this._active = target;
        this._holdMs = 0;
        this._cycle++;
        this._schedule(true);
      } else {
        this._schedule();
      }
      this.requestUpdate();
    };
    this._onEditorSelect = () => this._followEditor();
    // Swiping. A drag follows the pointer and slides whatever the transition, as a fading card under a finger feels broken.
    this._onPointerDown = (event) => {
      this._dragged = false;
      const s4 = this._settings;
      if (!s4?.swipe || this._drag || event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      if (this._visible().filter(Boolean).length < 2) {
        return;
      }
      const stage = this._stage();
      if (!stage) {
        return;
      }
      if (stage.contains(event.target)) {
        const box = stage.getBoundingClientRect();
        if (!inSwipeArea(s4.swipeArea, event.clientY, box.top, box.height) || claimsSideways(event.composedPath(), stage)) {
          return;
        }
      }
      this._drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, sideways: false, neighbour: -1 };
    };
    this._onPointerMove = (event) => {
      const drag = this._drag;
      if (!drag || drag.pointer !== event.pointerId) {
        return;
      }
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.sideways) {
        if (Math.hypot(dx, dy) < DRAG_SLOP) {
          return;
        }
        if (Math.abs(dy) >= Math.abs(dx)) {
          this._drag = void 0;
          return;
        }
        drag.sideways = true;
        this._finishSlide();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        this._stage()?.classList.add("moving", "dragging");
        this._transitioning = true;
        this._schedule();
      }
      drag.dx = dx;
      const step = dx < 0 ? 1 : -1;
      const neighbour = nextIndex(this._visible(), this._active, step);
      const slides = this.renderRoot.querySelectorAll(".slide");
      if (drag.neighbour !== neighbour && drag.neighbour >= 0) {
        slides[drag.neighbour]?.style.removeProperty("transform");
        slides[drag.neighbour]?.style.removeProperty("visibility");
        slides[drag.neighbour]?.style.removeProperty("opacity");
      }
      drag.neighbour = neighbour;
      this._cards[neighbour].hass = this.hass;
      const width = this._stage()?.clientWidth ?? 0;
      const current = slides[this._active];
      const next = slides[neighbour];
      for (const slide of [current, next]) {
        slide.style.transition = "none";
        slide.style.visibility = "visible";
        slide.style.opacity = "1";
      }
      current.style.transform = `translateX(${dx}px)`;
      next.style.transform = `translateX(${dx + step * (width + this._gap())}px)`;
    };
    this._onPointerUp = (event) => {
      const drag = this._drag;
      if (!drag || drag.pointer !== event.pointerId) {
        return;
      }
      this._drag = void 0;
      if (!drag.sideways) {
        return;
      }
      this._dragged = true;
      this._stage()?.classList.remove("dragging");
      const width = this._stage()?.clientWidth ?? 0;
      const step = drag.dx < 0 ? 1 : -1;
      const commit = Math.abs(drag.dx) > width * COMMIT_SHARE && drag.neighbour !== this._active;
      if (reducedMotion()) {
        this._finishSlide();
        if (commit) {
          this._active = drag.neighbour;
          this._cycle++;
        }
        this._holdAfterTouch();
        return;
      }
      const slides = this.renderRoot.querySelectorAll(".slide");
      const current = slides[this._active];
      const next = slides[drag.neighbour];
      for (const slide of [current, next]) {
        slide.style.transition = `transform ${SETTLE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`;
      }
      const span = width + this._gap();
      current.style.transform = commit ? `translateX(${-step * span}px)` : "translateX(0)";
      next.style.transform = commit ? "translateX(0)" : `translateX(${step * span}px)`;
      if (commit) {
        this._active = drag.neighbour;
        this._cycle++;
      }
      this._awaitTransition(commit ? next : current, "transform", SETTLE_MS);
      this._holdAfterTouch();
    };
    this._onPointerCancel = (event) => {
      if (this._drag?.pointer !== event.pointerId) {
        return;
      }
      this._drag = void 0;
      this._stage()?.classList.remove("dragging");
      this._finishSlide();
      this._schedule();
    };
    /**
     * Keeps a sideways drag from the browser. The frame's touch-action doesn't reach into a card that is a scroll container
     * of its own, as the markdown card is, and there the browser would take the drag for panning and cancel it.
     */
    this._touchMove = {
      handleEvent: (event) => {
        if (this._drag?.sideways && event.cancelable) {
          event.preventDefault();
        }
      },
      passive: false
    };
    /** The click that ends a drag is swallowed, so a swipe over a button doesn't also press it. */
    this._swallowDragClick = (event) => {
      if (this._dragged) {
        this._dragged = false;
        event.preventDefault();
        event.stopPropagation();
      }
    };
  }
  /** Loads Home Assistant's stack editor first, which brings the card editor and the card picker the editor uses. */
  static async getConfigElement() {
    const helpers = await window.loadCardHelpers();
    const stack = await helpers.createCardElement({ type: "vertical-stack", cards: [] });
    await customElements.whenDefined(stack.localName);
    const Stack = customElements.get(stack.localName);
    await Stack.getConfigElement();
    return document.createElement("rotating-card-editor");
  }
  static getStubConfig() {
    return { type: "custom:rotating-card", cards: [] };
  }
  setConfig(config) {
    const next = settings(config);
    this._settings = next;
    const json = JSON.stringify(next.cards);
    if (json !== this._cardsJson) {
      this._cardsJson = json;
      this._buildCards(next.cards);
    }
    this._schedule(true);
  }
  async getCardSize() {
    if (this._settings?.height) {
      return Math.ceil(this._settings.height / 50);
    }
    const sizes = await Promise.all(this._cards.map((card) => card.getCardSize()));
    return Math.max(1, ...sizes);
  }
  /**
   * The largest of the children's own rows and columns, so a sections view gives the card the room its biggest card
   * asks for. The layout tab sets the card's own size over it, though never under the rows one of them needs. With a card
   * that asks for no number of rows, the rows are automatic. With no cards at all, it has room for saying so.
   */
  getGridOptions() {
    if (this._settings && !this._settings.cards.length) {
      return { rows: 2, min_rows: 2 };
    }
    const options = this._cards.map((card) => card.getGridOptions?.() ?? {});
    const most = (key) => {
      const numbers = options.map((option) => option[key]).filter((value) => typeof value === "number");
      return numbers.length ? Math.max(...numbers) : void 0;
    };
    const height = this._settings?.height;
    const numbered = options.every((option) => typeof option.rows === "number");
    const asked = height ? Math.ceil((height + 8) / 64) : numbered ? most("rows") : void 0;
    const least = most("min_rows");
    const strip = this._outside() ? 1 : 0;
    const grid = { rows: "auto" };
    if (asked !== void 0) {
      grid.rows = (height ? asked : Math.max(asked, least ?? 0)) + strip;
    }
    if (least !== void 0) {
      grid.min_rows = (height ? Math.min(asked, least) : least) + strip;
    }
    const columns = options.some((option) => option.columns === "full") ? "full" : most("columns");
    if (columns !== void 0) {
      grid.columns = columns;
    }
    const minColumns = most("min_columns");
    if (minColumns !== void 0) {
      grid.min_columns = minColumns;
    }
    return grid;
  }
  connectedCallback() {
    super.connectedCallback();
    document.addEventListener("visibilitychange", this._onPageVisibility);
    window.addEventListener(EDITOR_SELECT_EVENT, this._onEditorSelect);
    this._schedule();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("visibilitychange", this._onPageVisibility);
    window.removeEventListener(EDITOR_SELECT_EVENT, this._onEditorSelect);
    this._clipObserver?.disconnect();
    this._clipObserver = void 0;
    this._drag = void 0;
    this._finishSlide();
    this._pause();
  }
  _buildCards(configs) {
    const create = () => {
      this._cards = configs.map((config) => {
        const card = document.createElement("hui-card");
        card.hass = this.hass;
        card.preview = this.preview;
        card.config = config;
        card.load();
        return card;
      });
      this._active = Math.min(this._active, Math.max(0, this._cards.length - 1));
      this._editorChoice = void 0;
      this._followEditor();
      this._schedule(true);
      this.requestUpdate();
    };
    if (customElements.get("hui-card")) {
      create();
    } else {
      customElements.whenDefined("hui-card").then(create);
    }
  }
  /**
   * Home Assistant hands the card every state change in the house. It goes on to the cards, and the card itself, which
   * reads only the language, is drawn again only for another one.
   */
  shouldUpdate(changed) {
    const previous = changed.get("hass");
    if (changed.size !== 1 || !previous || this._language(previous) !== this._language(this.hass)) {
      return true;
    }
    this._giveHass();
    return false;
  }
  willUpdate(changed) {
    if (changed.has("preview")) {
      this._followEditor();
      this._cards.forEach((card) => card.preview = this.preview);
    }
    if (changed.has("hass")) {
      this._giveHass();
    }
  }
  _giveHass() {
    this._cards.forEach((card, index) => {
      if (this._receives(index)) {
        card.hass = this.hass;
      }
    });
  }
  /** Whether a card gets every update of Home Assistant's state, or only when it is shown. */
  _receives(index) {
    return this._settings?.hiddenCards !== "frozen" || index === this._active || this.preview;
  }
  _visible() {
    return this._cards.map((card) => !card.hasAttribute("hidden"));
  }
  _outside() {
    const s4 = this._settings;
    if (!s4) {
      return false;
    }
    const indicator = s4.indicator === "dots" || s4.indicator === "timeline" && s4.autoRotate;
    return indicator && s4.placement === "outside" || s4.countdown && s4.autoRotate && s4.countdownPlacement === "outside";
  }
  render() {
    const s4 = this._settings;
    if (!s4) {
      return A;
    }
    if (!s4.cards.length) {
      return b2`<ha-card class="empty">${problem("setup", this._text("common.empty"))}</ha-card>`;
    }
    if (!this._cards.length) {
      return A;
    }
    const visible = this._visible();
    const shown = visible.filter(Boolean).length;
    const spot = (placement, position) => shown > 1 ? this._spot(visible, placement, position) : void 0;
    const strip = (position) => {
      const content = spot("outside", position);
      return content ? b2`<div class=${`strip ${position}`}>${content.html}</div>` : A;
    };
    const overlay = (position) => {
      const content = spot("inside", position);
      return content ? b2`<div class=${e6({ overlay: true, [`at-${position}`]: true, [`with-${content.kind}`]: true })}>
                      ${content.html}
                  </div>` : A;
    };
    const keys = s4.swipe && shown > 1 && s4.indicator !== "dots";
    const height = s4.height && this.layout !== "grid" ? `${s4.height}px` : "";
    return b2`
            <div
                class=${e6({ frame: true, swipe: s4.swipe && shown > 1 })}
                style=${height ? `height:${height}` : ""}
                tabindex=${keys ? "0" : A}
                role=${keys ? "group" : A}
                aria-label=${keys ? this._cardOf(visible.slice(0, this._active).filter(Boolean).length, shown) : A}
                @keydown=${keys ? this._onFrameKey : A}
                @pointerdown=${this._onPointerDown}
                @pointermove=${this._onPointerMove}
                @pointerup=${this._onPointerUp}
                @pointercancel=${this._onPointerCancel}
                @touchmove=${s4.swipe ? this._touchMove : A}
                @click=${this._swallowDragClick}
            >
                ${strip("top")}
                <div
                    class=${e6({ stage: true, [`effect-${s4.effect}`]: true })}
                    style=${`--rotating-card-transition: ${s4.transitionTime * 1e3}ms`}
                    @card-visibility-changed=${this._onCardVisibility}
                >
                    ${this._cards.map(
      (card, index) => b2`<div
                                class=${e6({ slide: true, active: index === this._active })}
                                aria-hidden=${index === this._active ? "false" : "true"}
                            >
                                ${card}
                            </div>`
    )}
                    ${overlay("top")} ${overlay("bottom")}
                </div>
                ${strip("bottom")}
            </div>
        `;
  }
  /**
   * What goes in one spot by the card's edge, the indicator, the countdown or both. Its kind names the timeline when
   * the spot has one, as the timeline runs along the very edge where the rest keeps off it.
   */
  _spot(visible, placement, position) {
    const s4 = this._settings;
    const indicator = s4.indicator !== "none" && (s4.indicator === "dots" || s4.autoRotate) && s4.placement === placement && s4.position === position;
    const countdown = s4.countdown && s4.autoRotate && s4.countdownPlacement === placement && s4.countdownPosition === position;
    if (!indicator && !countdown) {
      return void 0;
    }
    const seconds = countdown ? this._countdown() : A;
    const timeline = indicator && s4.indicator === "timeline";
    return {
      kind: timeline ? "timeline" : "marks",
      html: b2`<div class=${e6({ group: true, [`at-${position}`]: true, "with-timeline": timeline })}>
                ${indicator ? this._indicator(visible) : A}${seconds}
            </div>`
    };
  }
  /**
   * The seconds left, counted by a stepped animation on the browser's own clock, the timeline's, as a timer of the
   * card's own drifts on a busy page. It ends on 0, which shows until the next card has come in.
   */
  _countdown() {
    const [before, after] = this._text("common.seconds_left").split("{n}");
    if (this._transitioning) {
      return b2`<span class="countdown" aria-hidden="true">${before}0${after}</span>`;
    }
    const duration = this._runLength();
    const elapsed = duration - (this._remaining ?? duration);
    const from = Math.ceil(duration / 1e3);
    return b2`<span class="countdown" aria-hidden="true"
            >${before}${i6(
      `${this._cycle}-${this._runs}`,
      b2`<span
                    class=${e6({ "countdown-value": true, paused: this._paused })}
                    style=${`--rotating-card-from:${from};${bySeconds(duration, elapsed)}`}
                ></span>`
    )}${after}</span
        >`;
  }
  /** What a screen reader calls the card at a place among those shown. */
  _cardOf(position, count) {
    return this._text("common.card_of").replace("{n}", String(position + 1)).replace("{count}", String(count));
  }
  _indicator(visible) {
    const s4 = this._settings;
    if (s4.indicator === "timeline") {
      const duration = this._runLength();
      const elapsed = duration - (this._remaining ?? duration);
      return b2`<div class=${e6({ timeline: true, hidden: this._transitioning })}>
                ${i6(
        `${this._cycle}-${this._runs}`,
        b2`<div
                        class=${e6({ fill: true, paused: this._paused })}
                        style=${reducedMotion() ? bySeconds(duration, elapsed) : `animation-duration:${duration}ms;animation-delay:${-elapsed}ms`}
                    ></div>`
      )}
            </div>`;
    }
    const indexes = visible.flatMap((shown, index) => shown ? [index] : []);
    return b2`<div class="dots" role="group" @keydown=${this._onDotKey}>
            ${indexes.map(
      (index, position) => s4.swipe ? b2`<button
                          class=${e6({ dot: true, on: index === this._active })}
                          aria-label=${this._cardOf(position, indexes.length)}
                          aria-current=${index === this._active ? "true" : "false"}
                          @click=${() => this._jump(index)}
                      ></button>` : b2`<span class=${e6({ dot: true, on: index === this._active })}></span>`
    )}
        </div>`;
  }
  updated() {
    this._watchClipping();
  }
  /**
   * A card taller or wider than the room the card holds is cut at its edge. Only those are clipped, as clipping every
   * card would cut off the shadows themes give the cards.
   */
  _watchClipping() {
    this._clipObserver ?? (this._clipObserver = new ResizeObserver(() => this._updateClipping()));
    this.renderRoot.querySelectorAll(".slide").forEach((slide) => {
      this._clipObserver.observe(slide);
      const content = slide.querySelector("hui-card > *");
      const drawn = content?.shadowRoot?.firstElementChild;
      for (const element of [content, drawn]) {
        if (element) {
          this._clipObserver.observe(element);
        }
      }
    });
  }
  _updateClipping() {
    this.renderRoot.querySelectorAll(".slide").forEach((slide) => {
      const content = slide.querySelector("hui-card > *");
      const height = content ? Math.max(content.offsetHeight, content.scrollHeight) : 0;
      const width = content ? Math.max(content.offsetWidth, content.scrollWidth) : 0;
      const over = height > slide.clientHeight + 1 || width > slide.clientWidth + 1;
      slide.classList.toggle("clipped", over);
    });
  }
  _language(hass) {
    return hass?.locale?.language ?? hass?.language ?? browserLanguage();
  }
  _text(key) {
    return translate(this._language(this.hass), key);
  }
  // The rotation. One timer runs while the card is on screen and nothing holds it, and a pause keeps what was left.
  /** Starts or stops the timer for what holds the rotation now. `restart` gives the current card its full interval. */
  _schedule(restart = false) {
    if (restart) {
      this._remaining = void 0;
    }
    const held = !this.isConnected || document.visibilityState === "hidden" || !!this._drag?.sideways || this._transitioning || !this._settings?.autoRotate || this._editorChoice !== void 0 || this._visible().filter(Boolean).length < 2;
    if (held) {
      this._pause();
      return;
    }
    if (this._timer !== void 0 && !restart) {
      return;
    }
    window.clearTimeout(this._timer);
    const delay = this._remaining ?? this._runLength();
    this._remaining = delay;
    this._dueAt = Date.now() + delay;
    this._timer = window.setTimeout(() => this._advance(), delay);
    this._paused = false;
    this._runs++;
  }
  /** How long the shown card stays, in milliseconds: its interval, and the wait after a swipe or a tap. */
  _runLength() {
    const s4 = this._settings;
    return cardInterval(s4.cards[this._active], s4.interval) * 1e3 + this._holdMs;
  }
  _pause() {
    if (this._timer !== void 0) {
      window.clearTimeout(this._timer);
      this._timer = void 0;
      this._remaining = Math.max(0, this._dueAt - Date.now());
      this._runs++;
    }
    this._paused = true;
  }
  _advance() {
    this._timer = void 0;
    const s4 = this._settings;
    if (!s4) {
      return;
    }
    const left = this._timelineLeft();
    if (left > 0) {
      this._dueAt = Date.now() + left;
      this._timer = window.setTimeout(() => this._advance(), left);
      return;
    }
    if (s4.hiddenCards === "frozen") {
      this._cards.forEach((card) => card.hass = this.hass);
    }
    const target = nextIndex(this._visible(), this._active, 1);
    this._show(target, 1, s4.effect);
    this._schedule(true);
  }
  /** Shows a card, coming in from `step`'s side when it slides. */
  _show(target, step, effect) {
    if (target === this._active) {
      return;
    }
    const from = this._active;
    this._holdMs = 0;
    this._cards[target].hass = this.hass;
    this._finishSlide();
    if (effect !== "none" && !reducedMotion()) {
      if (effect === "slide") {
        this._slide(from, target, step, this._settings);
      } else {
        const incoming = this.renderRoot.querySelectorAll(".slide")[target];
        this._awaitTransition(incoming, "opacity", this._settings.transitionTime * 1e3);
      }
    }
    this._active = target;
    this._cycle++;
  }
  /** Slides `target` in. A step forward moves the cards the configured way, a step back the other way. */
  _slide(from, target, step, s4) {
    const slides = this.renderRoot.querySelectorAll(".slide");
    const incoming = slides[target];
    const outgoing = slides[from];
    const stage = incoming?.parentElement;
    if (!incoming || !outgoing || !stage) {
      return;
    }
    stage.classList.add("moving");
    for (const slide of [incoming, outgoing]) {
      slide.style.transition = "none";
      slide.style.visibility = "visible";
      slide.style.opacity = "1";
    }
    const axis = s4.direction === "left" || s4.direction === "right" ? "X" : "Y";
    const fromSide = (s4.direction === "left" || s4.direction === "up" ? 1 : -1) * step;
    const ms = s4.transitionTime * 1e3;
    const gap = this._gap();
    const away = (side) => `translate${axis}(calc(${side * 100}% ${side < 0 ? "-" : "+"} ${gap}px))`;
    incoming.style.transform = away(fromSide);
    incoming.getBoundingClientRect();
    for (const slide of [incoming, outgoing]) {
      slide.style.transition = `transform ${ms}ms cubic-bezier(0.4, 0, 0.2, 1)`;
    }
    incoming.style.transform = `translate${axis}(0)`;
    outgoing.style.transform = away(-fromSide);
    this._awaitTransition(incoming, "transform", ms);
  }
  /**
   * Holds the rotation and hides the timeline until the browser ends the transition of `property` on `slide`. A timer of
   * its own would drift from the transition on a busy page, which starts the transition late and fires the timer late.
   */
  _awaitTransition(slide, property, ms) {
    this._transitioning = true;
    const done = () => {
      this._finishSlide();
      this._schedule();
    };
    const listener = (event) => {
      if (event.target === slide && event.propertyName === property) {
        done();
      }
    };
    slide?.addEventListener("transitionend", listener);
    this._stopListening = () => slide?.removeEventListener("transitionend", listener);
    this._settle = window.setTimeout(done, ms + TRANSITION_GRACE_MS);
  }
  /** What is left of the timeline's or the countdown's run, in milliseconds, or 0 when neither is running. */
  _timelineLeft() {
    const runs = [...this.renderRoot.querySelectorAll(".fill, .countdown-value")].map((element) => {
      const animation = element.getAnimations?.()[0];
      if (!animation || animation.playState !== "running") {
        return 0;
      }
      const timing = animation.effect?.getComputedTiming();
      return Number(timing?.endTime ?? 0) - Number(timing?.localTime ?? 0);
    });
    const left = Math.max(0, ...runs);
    return left > 16 ? left : 0;
  }
  /** The space between sliding cards, the theme's gap between a stack's cards. */
  _gap() {
    const stage = this._stage();
    return stage && parseFloat(getComputedStyle(stage).getPropertyValue("--stack-card-gap")) || 8;
  }
  /** Ends a slide or a swipe at once, leaving the slides to their classes. */
  _finishSlide() {
    window.clearTimeout(this._settle);
    this._settle = void 0;
    this._stopListening?.();
    this._stopListening = void 0;
    this._transitioning = false;
    const slides = [...this.renderRoot.querySelectorAll(".slide")];
    slides.forEach((slide) => {
      slide.style.transition = "none";
      slide.style.removeProperty("transform");
      slide.style.removeProperty("visibility");
      slide.style.removeProperty("opacity");
    });
    this._stage()?.classList.remove("moving");
    slides[0]?.getBoundingClientRect();
    slides.forEach((slide) => slide.style.removeProperty("transition"));
  }
  _stage() {
    return this.renderRoot.querySelector(".stage");
  }
  /** A swipe or a tap on a dot gives the shown card a fresh run, longer by the wait the config gives. */
  _holdAfterTouch() {
    this._holdMs = this._settings.resumeAfter * 1e3;
    window.clearTimeout(this._timer);
    this._timer = void 0;
    this._schedule(true);
  }
  _jump(index) {
    this._show(index, index > this._active ? 1 : -1, this._settings.effect);
    this._holdAfterTouch();
  }
  /** In the editor's preview, shows the card whose tab is chosen and holds the rotation while one is. */
  _followEditor() {
    if (!this.preview || !editorChoice || editorChoice.cards !== this._cardsJson) {
      return;
    }
    const index = editorChoice.index;
    if (index >= 0 && index < this._cards.length) {
      if (index !== this._active) {
        this._finishSlide();
        this._active = index;
        this._cycle++;
      }
      this._editorChoice = index;
    } else {
      this._editorChoice = void 0;
    }
    this._schedule(true);
  }
};
RotatingCard.styles = [
  lookMessage,
  i`
            :host {
                display: block;
                height: 100%;
            }
            .frame {
                position: relative;
                display: flex;
                flex-direction: column;
                height: 100%;
            }
            .stage {
                position: relative;
                flex: 1 1 auto;
                min-height: 0;
                display: grid;
                grid-template: minmax(0, 1fr) / minmax(0, 1fr);
            }
            .frame.swipe {
                touch-action: pan-y;
            }
            .frame:focus {
                outline: none;
            }
            /* Drawn over the cards, which would cover the frame's own outline. */
            .frame:focus-visible::after {
                content: "";
                position: absolute;
                inset: 0;
                border-radius: var(--ha-card-border-radius, 12px);
                outline: 2px solid var(--primary-color);
                outline-offset: -2px;
                pointer-events: none;
            }
            .stage.moving {
                overflow: clip;
            }
            .stage.dragging {
                user-select: none;
                cursor: grabbing;
            }
            .slide {
                grid-area: 1 / 1;
                min-width: 0;
                min-height: 0;
                visibility: hidden;
                opacity: 0;
            }
            .slide.active {
                visibility: visible;
                opacity: 1;
            }
            .slide.clipped {
                overflow: clip;
            }
            .slide > hui-card {
                display: block;
                height: 100%;
            }
            .effect-fade .slide {
                transition:
                    opacity var(--rotating-card-transition) ease,
                    visibility 0s linear var(--rotating-card-transition);
            }
            .effect-fade .slide.active {
                transition:
                    opacity var(--rotating-card-transition) ease,
                    visibility 0s;
            }

            .overlay {
                position: absolute;
                inset: 0;
                pointer-events: none;
                display: flex;
                justify-content: center;
            }
            .overlay.at-bottom {
                align-items: flex-end;
            }
            .overlay.at-top {
                align-items: flex-start;
            }
            .overlay.with-marks.at-bottom {
                padding-bottom: 4px;
            }
            .overlay.with-marks.at-top {
                padding-top: 4px;
            }
            /* Over the card, the dots and the countdown sit on its own background, so they read over whatever is there. */
            .overlay .group:not(.with-timeline),
            .overlay .group.with-timeline .countdown {
                padding: 4px 8px;
                border-radius: 11px;
                background: color-mix(in srgb, var(--ha-card-background, var(--card-background-color, #fff)) 85%, transparent);
            }
            /* The timeline runs along the card's own edge, inside its corners. */
            .overlay.with-timeline {
                border-radius: var(--ha-card-border-radius, 12px);
                overflow: hidden;
            }
            .strip {
                display: flex;
                justify-content: center;
                flex: none;
            }
            .strip.bottom {
                padding-top: 8px;
            }
            .strip.top {
                padding-bottom: 8px;
            }

            /* The indicator and the countdown in one spot. The timeline keeps to the edge, and the seconds keep off it. */
            .group {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 10px;
            }
            .group.with-timeline {
                width: 100%;
                flex-direction: column;
                gap: 4px;
            }
            .group.with-timeline.at-bottom {
                flex-direction: column-reverse;
            }
            .countdown {
                font-size: 12px;
                line-height: 14px;
                color: var(--secondary-text-color);
                font-variant-numeric: tabular-nums;
                white-space: nowrap;
                pointer-events: none;
            }
            /* The animation runs a progress from 0 to 1 in whole-second steps, and the seconds are worked out from it. Firefox
           doesn't animate a value given in keyframes with var(), so the keyframes hold only plain numbers. */
            .countdown-value {
                animation-name: rotating-card-count;
                animation-fill-mode: both;
                --rotating-card-seconds: calc(var(--rotating-card-from) * (1 - var(--rotating-card-progress)));
                counter-reset: rotating-card-seconds var(--rotating-card-seconds);
            }
            .countdown-value::after {
                content: counter(rotating-card-seconds);
            }
            .countdown-value.paused {
                animation-play-state: paused;
            }
            @keyframes rotating-card-count {
                from {
                    --rotating-card-progress: 0;
                }
                to {
                    --rotating-card-progress: 1;
                }
            }

            .dots {
                display: flex;
                gap: 6px;
                pointer-events: auto;
            }
            .dot {
                display: block;
                box-sizing: border-box;
                width: 6px;
                height: 6px;
                padding: 0;
                border: 0;
                border-radius: 3px;
                background: color-mix(in srgb, var(--secondary-text-color) 45%, transparent);
                transition:
                    width ${SETTLE_MS}ms ease,
                    background-color ${SETTLE_MS}ms ease;
            }
            span.dot {
                pointer-events: none;
            }
            button.dot {
                cursor: pointer;
                position: relative;
            }
            /* A larger target for a finger than the dot it draws. */
            button.dot::after {
                content: "";
                position: absolute;
                inset: -8px -3px;
            }
            .dot.on {
                width: 16px;
                background: var(--primary-color);
            }
            @media (hover: hover) {
                button.dot:not(.on):hover {
                    background: var(--primary-text-color);
                }
            }
            button.dot:focus-visible {
                outline: 2px solid var(--primary-color);
                outline-offset: 1px;
            }

            .timeline {
                position: relative;
                width: 100%;
                height: 4px;
                background: color-mix(in srgb, var(--secondary-text-color) 14%, transparent);
            }
            .timeline.hidden {
                visibility: hidden;
            }
            .strip .timeline {
                border-radius: 2px;
                overflow: hidden;
            }
            .fill {
                height: 100%;
                background: var(--primary-color);
                transform-origin: left;
                animation-name: fill;
                animation-timing-function: linear;
                animation-fill-mode: both;
            }
            .fill.paused {
                animation-play-state: paused;
            }
            @keyframes fill {
                from {
                    transform: scaleX(0);
                }
                to {
                    transform: scaleX(1);
                }
            }

            .empty {
                box-sizing: border-box;
                display: flex;
                height: 100%;
                min-height: 120px;
                padding: 16px;
            }

            @media (prefers-reduced-motion: reduce) {
                .effect-fade .slide,
                .effect-fade .slide.active,
                .dot {
                    transition: none;
                }
            }
        `
];
__decorateClass([
  n4({ attribute: false })
], RotatingCard.prototype, "hass", 2);
__decorateClass([
  n4({ type: Boolean })
], RotatingCard.prototype, "preview", 2);
__decorateClass([
  n4({ attribute: false })
], RotatingCard.prototype, "layout", 2);
__decorateClass([
  r5()
], RotatingCard.prototype, "_settings", 2);
__decorateClass([
  r5()
], RotatingCard.prototype, "_active", 2);
__decorateClass([
  r5()
], RotatingCard.prototype, "_cycle", 2);
__decorateClass([
  r5()
], RotatingCard.prototype, "_paused", 2);
__decorateClass([
  r5()
], RotatingCard.prototype, "_runs", 2);
__decorateClass([
  r5()
], RotatingCard.prototype, "_transitioning", 2);
function bySeconds(duration, elapsed) {
  const seconds = Math.ceil(duration / 1e3);
  const delay = duration - seconds * 1e3 - elapsed;
  return `animation-duration:${seconds * 1e3}ms;animation-delay:${delay}ms;animation-timing-function:steps(${seconds})`;
}
function reducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}
if (!customElements.get("rotating-card")) {
  customElements.define("rotating-card", RotatingCard);
  console.info(
    `%c  ROTATING-CARD 
%c  ${CARD_VERSION}    `,
    "color: orange; font-weight: bold; background: black",
    "color: white; font-weight: bold; background: dimgray"
  );
  const registry = window;
  registry.customCards = registry.customCards ?? [];
  registry.customCards.push({
    type: "rotating-card",
    name: translate(browserLanguage(), "common.name"),
    description: translate(browserLanguage(), "common.description"),
    preview: false,
    documentationURL: "https://github.com/jesmak/rotating-card"
  });
}
export {
  RotatingCard
};
