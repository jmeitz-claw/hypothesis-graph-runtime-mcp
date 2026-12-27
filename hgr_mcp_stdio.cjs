#!/usr/bin/env node
"use strict";

// src/sha256.ts
var K = new Uint32Array([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
function rotr(x, n) {
  return x >>> n | x << 32 - n;
}
function utf8Bytes(text) {
  return new TextEncoder().encode(text);
}
function sha256Bytes(bytes) {
  const bitLen = bytes.length * 8;
  const withPadLen = bytes.length + 9 + 63 >> 6 << 6;
  const padded = new Uint8Array(withPadLen);
  padded.set(bytes);
  padded[bytes.length] = 128;
  const view = new DataView(padded.buffer);
  const high = Math.floor(bitLen / 4294967296);
  const low = bitLen >>> 0;
  view.setUint32(withPadLen - 8, high);
  view.setUint32(withPadLen - 4, low);
  let h0 = 1779033703;
  let h1 = 3144134277;
  let h2 = 1013904242;
  let h3 = 2773480762;
  let h4 = 1359893119;
  let h5 = 2600822924;
  let h6 = 528734635;
  let h7 = 1541459225;
  const w = new Uint32Array(64);
  for (let offset = 0; offset < withPadLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4);
    }
    for (let i = 16; i < 64; i += 1) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const s0 = rotr(w15, 7) ^ rotr(w15, 18) ^ w15 >>> 3;
      const s1 = rotr(w2, 17) ^ rotr(w2, 19) ^ w2 >>> 10;
      w[i] = w[i - 16] + s0 + w[i - 7] + s1 >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = e & f ^ ~e & g;
      const temp1 = h + S1 + ch + K[i] + w[i] >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = a & b ^ a & c ^ b & c;
      const temp2 = S0 + maj >>> 0;
      h = g;
      g = f;
      f = e;
      e = d + temp1 >>> 0;
      d = c;
      c = b;
      b = a;
      a = temp1 + temp2 >>> 0;
    }
    h0 = h0 + a >>> 0;
    h1 = h1 + b >>> 0;
    h2 = h2 + c >>> 0;
    h3 = h3 + d >>> 0;
    h4 = h4 + e >>> 0;
    h5 = h5 + f >>> 0;
    h6 = h6 + g >>> 0;
    h7 = h7 + h >>> 0;
  }
  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0);
  outView.setUint32(4, h1);
  outView.setUint32(8, h2);
  outView.setUint32(12, h3);
  outView.setUint32(16, h4);
  outView.setUint32(20, h5);
  outView.setUint32(24, h6);
  outView.setUint32(28, h7);
  return out;
}
function sha256Hex(text) {
  const digest = sha256Bytes(utf8Bytes(text));
  let hex = "";
  for (const byte of digest) {
    hex += byte.toString(16).padStart(2, "0");
  }
  return hex;
}

// src/canonical.ts
function canonicalizeNumber(value) {
  if (!Number.isFinite(value)) {
    throw new Error("Cannot canonicalize non-finite number");
  }
  if (Object.is(value, -0)) return "0";
  return JSON.stringify(value);
}
function canonicalJson(value) {
  return encode(value);
}
function encode(value) {
  if (value === null) return "null";
  const kind = typeof value;
  switch (kind) {
    case "boolean":
      return value === true ? "true" : "false";
    case "number":
      return canonicalizeNumber(value);
    case "string":
      return JSON.stringify(value);
    case "object": {
      if (Array.isArray(value)) {
        return `[${value.map((item) => encode(item === void 0 ? null : item)).join(",")}]`;
      }
      const record = value;
      const keys = Object.keys(record).filter((key) => record[key] !== void 0).sort();
      const parts = keys.map((key) => `${JSON.stringify(key)}:${encode(record[key])}`);
      return `{${parts.join(",")}}`;
    }
    case "undefined":
    case "bigint":
    case "function":
    case "symbol":
      throw new Error(`Cannot canonicalize ${kind}`);
    default: {
      const exhaustive = kind;
      throw new Error(`Cannot canonicalize ${String(exhaustive)}`);
    }
  }
}
function canonicalSha256(value) {
  return sha256Hex(canonicalJson(value));
}
function sortStrings(values) {
  return [...values].sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
}

// src/math.ts
function clamp(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}
function clampPrior(value) {
  return clamp(value, 0.01, 0.99);
}
function clampUnit(value) {
  return clamp(value, 0, 1);
}
function clampAttenuation(value) {
  return clamp(value, 0.01, 0.99);
}
function logit(p) {
  const x = clampPrior(p);
  return Math.log(x / (1 - x));
}
function sigmoid(x) {
  if (x >= 0) {
    const z2 = Math.exp(-x);
    return 1 / (1 + z2);
  }
  const z = Math.exp(x);
  return z / (1 + z);
}
function binaryEntropy(p) {
  if (p === 0.5) return 1;
  if (p <= 0 || p >= 1) return 0;
  return -p * Math.log2(p) - (1 - p) * Math.log2(1 - p);
}
function tokenize(statement) {
  const tokens = /* @__PURE__ */ new Set();
  const matches = statement.toLowerCase().match(/[a-z0-9]+/g);
  if (matches === null) return tokens;
  for (const token of matches) {
    if (token.length > 2) tokens.add(token);
  }
  return tokens;
}
function jaccard(a, b) {
  if (a.size === 0 && b.size === 0) return 1;
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  for (const token of small) {
    if (large.has(token)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 1 : intersection / union;
}
function round12(value) {
  return Math.round(value * 1e12) / 1e12;
}

// src/derive.ts
function evidenceSort(a, b) {
  if (a.step !== b.step) return a.step - b.step;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}
function dampingFactor(k, config) {
  if (config.sourceDamping === "attenuation") {
    return config.sourceAttenuation ** (k - 1);
  }
  return 1 / k;
}
function independentEvidence(node) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  const ordered = [...node.evidence].sort(evidenceSort);
  for (const item of ordered) {
    if (seen.has(item.content_hash)) continue;
    seen.add(item.content_hash);
    out.push(item);
  }
  return out;
}
function localLogOdds(node, config) {
  const independent = independentEvidence(node);
  const bySource = /* @__PURE__ */ new Map();
  for (const item of independent) {
    const list = bySource.get(item.source_id) ?? [];
    list.push(item);
    bySource.set(item.source_id, list);
  }
  let lo = logit(node.prior);
  const damping = [];
  const sources = sortStrings([...bySource.keys()]);
  for (const source of sources) {
    const items = (bySource.get(source) ?? []).sort(evidenceSort);
    let k = 0;
    for (const item of items) {
      k += 1;
      const factor = dampingFactor(k, config);
      damping.push({ id: item.id, k, factor });
      const signed = item.polarity === "support" ? 1 : -1;
      lo += signed * item.weight * item.reliability * factor;
    }
  }
  return { lo, damping };
}
function topoOrder(nodes) {
  const indegree = /* @__PURE__ */ new Map();
  const children = /* @__PURE__ */ new Map();
  for (const id of nodes.keys()) {
    indegree.set(id, 0);
    children.set(id, []);
  }
  for (const node of nodes.values()) {
    for (const parent of node.parents) {
      if (!nodes.has(parent)) continue;
      indegree.set(node.id, (indegree.get(node.id) ?? 0) + 1);
      const list = children.get(parent) ?? [];
      list.push(node.id);
      children.set(parent, list);
    }
  }
  const ready = sortStrings([...nodes.keys()].filter((id) => (indegree.get(id) ?? 0) === 0));
  const order = [];
  while (ready.length > 0) {
    const id = ready.shift();
    order.push(id);
    const kids = sortStrings(children.get(id) ?? []);
    for (const child of kids) {
      const next = (indegree.get(child) ?? 0) - 1;
      indegree.set(child, next);
      if (next === 0) {
        ready.push(child);
        ready.sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
      }
    }
  }
  if (order.length !== nodes.size) {
    throw new Error("Graph is cyclic during derive");
  }
  return order;
}
function contradictedIds(contradictions) {
  const ids = /* @__PURE__ */ new Set();
  for (const item of contradictions) {
    for (const target of item.targets) ids.add(target);
  }
  return ids;
}
function statusFor(node, contradicted) {
  if (node.status === "blocked" || node.blocked_by.length > 0) return "blocked";
  if (node.confidence >= 0.8 && !contradicted) return "supported";
  if (node.confidence <= 0.35 || contradicted && node.confidence < 0.5) return "weakened";
  return "open";
}
function deriveGraph(rawNodes, criticFlags, config) {
  const attenuation = clampAttenuation(config.attenuation);
  const working = /* @__PURE__ */ new Map();
  const dampingByTarget = {};
  for (const raw of rawNodes) {
    const node = {
      ...raw,
      parents: sortStrings(raw.parents),
      assumptions: sortStrings(raw.assumptions),
      predictions: [...raw.predictions].sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0),
      evidence: [...raw.evidence].sort(evidenceSort),
      blocked_by: [],
      localDelta: 0,
      propDelta: 0
    };
    const local = localLogOdds(node, config);
    node.localDelta = local.lo - logit(node.prior);
    dampingByTarget[node.id] = local.damping;
    working.set(node.id, node);
  }
  const order = topoOrder(working);
  for (const id of order) {
    const node = working.get(id);
    let delta = node.localDelta;
    for (const parentId of node.parents) {
      const parent = working.get(parentId);
      if (parent === void 0) continue;
      delta += attenuation * parent.propDelta;
    }
    node.propDelta = delta;
    node.confidence = round12(sigmoid(logit(node.prior) + delta));
  }
  const invalidated = /* @__PURE__ */ new Set();
  for (const node of working.values()) {
    if (node.kind === "assumption" && node.confidence <= 0.35) {
      invalidated.add(node.id);
    }
  }
  const blocked = /* @__PURE__ */ new Set();
  for (const node of working.values()) {
    if (node.kind !== "hypothesis") continue;
    const reasons = [];
    for (const assumptionId of node.assumptions) {
      if (invalidated.has(assumptionId)) reasons.push(assumptionId);
    }
    if (reasons.length > 0) {
      blocked.add(node.id);
      node.blocked_by = sortStrings(reasons);
    }
  }
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of order) {
      const node = working.get(id);
      if (node.kind !== "hypothesis") continue;
      const reasons = new Set(node.blocked_by);
      for (const parentId of node.parents) {
        const parent = working.get(parentId);
        if (parent === void 0) continue;
        if (blocked.has(parentId) || parent.blocked_by.length > 0) {
          reasons.add(parentId);
          for (const inherited of parent.blocked_by) reasons.add(inherited);
        }
      }
      if (reasons.size > 0 && (!blocked.has(node.id) || reasons.size !== node.blocked_by.length)) {
        const next = sortStrings([...reasons]);
        if (next.join("\0") !== node.blocked_by.join("\0")) {
          node.blocked_by = next;
          blocked.add(node.id);
          changed = true;
        }
      }
    }
  }
  for (const node of working.values()) {
    if (blocked.has(node.id) || node.blocked_by.length > 0) {
      node.status = "blocked";
    }
  }
  const contradictions = [];
  for (const node of working.values()) {
    const items = independentEvidence(node);
    const support = items.filter((item) => item.polarity === "support");
    const oppose = items.filter((item) => item.polarity === "oppose");
    if (support.length >= 1 && oppose.length >= 1) {
      contradictions.push({
        id: `c_${canonicalSha256({ kind: "opposing_evidence", target: node.id }).slice(0, 16)}`,
        kind: "opposing_evidence",
        targets: [node.id],
        detail: `Target ${node.id} has ${support.length} supporting and ${oppose.length} opposing independent evidence items`,
        provenance: sortStrings([...support, ...oppose].map((item) => item.source_id)).join(",")
      });
    }
  }
  const predictionIndex = /* @__PURE__ */ new Map();
  for (const node of working.values()) {
    if (node.kind !== "hypothesis" || node.confidence < 0.5) continue;
    for (const prediction of node.predictions) {
      const list = predictionIndex.get(prediction.key) ?? [];
      list.push({ id: node.id, expectedValue: prediction.expectedValue, confidence: node.confidence });
      predictionIndex.set(prediction.key, list);
    }
  }
  for (const key of sortStrings([...predictionIndex.keys()])) {
    const entries = predictionIndex.get(key) ?? [];
    const values = new Set(entries.map((entry) => entry.expectedValue));
    if (values.size <= 1) continue;
    const targets = sortStrings(entries.map((entry) => entry.id));
    contradictions.push({
      id: `c_${canonicalSha256({ kind: "conflicting_prediction", key, targets }).slice(0, 16)}`,
      kind: "conflicting_prediction",
      targets,
      detail: `Hypotheses predict conflicting values for ${key}: ${sortStrings([...values]).join(" vs ")}`,
      provenance: key
    });
  }
  for (const assumptionId of sortStrings([...invalidated])) {
    const dependents = sortStrings(
      [...working.values()].filter((node) => node.kind === "hypothesis" && node.blocked_by.includes(assumptionId)).map((node) => node.id)
    );
    if (dependents.length === 0) continue;
    contradictions.push({
      id: `c_${canonicalSha256({ kind: "assumption_invalidated", assumptionId, dependents }).slice(0, 16)}`,
      kind: "assumption_invalidated",
      targets: [assumptionId, ...dependents],
      detail: `Assumption ${assumptionId} confidence <= 0.35 blocks ${dependents.join(",")}`,
      provenance: assumptionId
    });
  }
  const flags = [...criticFlags].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  for (const flag2 of flags) {
    contradictions.push({
      id: flag2.id,
      kind: "critic_flag",
      targets: [flag2.target],
      detail: flag2.reason,
      provenance: flag2.provenance
    });
  }
  contradictions.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const contradicted = contradictedIds(contradictions);
  const nodes = [];
  for (const id of sortStrings([...working.keys()])) {
    const node = working.get(id);
    const status = node.status === "blocked" ? "blocked" : statusFor(node, contradicted.has(node.id));
    nodes.push({
      id: node.id,
      kind: node.kind,
      statement: node.statement,
      region: node.region,
      prior: node.prior,
      confidence: node.confidence,
      status,
      parents: node.parents,
      assumptions: node.assumptions,
      predictions: node.predictions,
      evidence: node.evidence,
      blocked_by: node.blocked_by,
      created_step: node.created_step,
      last_selected_step: node.last_selected_step,
      feasibility: node.feasibility,
      relevance: node.relevance
    });
  }
  return { nodes, contradictions, dampingByTarget };
}
function findCycle(nodes, start) {
  const visiting = /* @__PURE__ */ new Set();
  const visited = /* @__PURE__ */ new Set();
  const stack = [];
  const dfs = (id) => {
    if (visiting.has(id)) {
      const idx = stack.indexOf(id);
      return [...stack.slice(idx), id];
    }
    if (visited.has(id)) return null;
    visiting.add(id);
    stack.push(id);
    const node = nodes.get(id);
    if (node !== void 0) {
      for (const parent of node.parents) {
        const cycle = dfs(parent);
        if (cycle !== null) return cycle;
      }
    }
    stack.pop();
    visiting.delete(id);
    visited.add(id);
    return null;
  };
  return dfs(start);
}

// src/errors.ts
var CycleError = class extends Error {
  code = "CYCLE";
  cycle;
  constructor(cycle, message) {
    super(message ?? `Cycle rejected: ${cycle.join(" -> ")}`);
    this.name = "CycleError";
    this.cycle = cycle;
  }
};
var EtagConflictError = class extends Error {
  code = "ETAG_CONFLICT";
  expected_etag;
  current_etag;
  constructor(expected_etag, current_etag) {
    super(`ETAG_CONFLICT: expected ${expected_etag} but current is ${current_etag}`);
    this.name = "EtagConflictError";
    this.expected_etag = expected_etag;
    this.current_etag = current_etag;
  }
};
var InputValidationError = class extends Error {
  code = "INPUT_VALIDATION";
  constructor(message) {
    super(message);
    this.name = "InputValidationError";
  }
};
var GraphError = class extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.name = "GraphError";
    this.code = code;
  }
};

// src/queue.ts
function resolvedStatus(status) {
  return status === "supported" || status === "weakened" || status === "blocked";
}
function regionStats(nodes) {
  const stats = /* @__PURE__ */ new Map();
  for (const node of nodes) {
    if (node.kind !== "hypothesis") continue;
    const current = stats.get(node.region) ?? { total: 0, resolved: 0, saturation: 0 };
    current.total += 1;
    if (resolvedStatus(node.status)) current.resolved += 1;
    stats.set(node.region, current);
  }
  for (const value of stats.values()) {
    value.saturation = value.total === 0 ? 0 : value.resolved / value.total;
  }
  return stats;
}
function saturationWarnings(nodes) {
  const stats = regionStats(nodes);
  const warnings = [];
  const regions = [...stats.keys()].sort();
  for (const region of regions) {
    const stat = stats.get(region);
    if (stat.total >= 3 && stat.saturation >= 0.75) {
      warnings.push({
        region,
        hypothesis_count: stat.total,
        region_saturation: round12(stat.saturation),
        message: `Region ${region} is saturated (${stat.resolved}/${stat.total} resolved)`
      });
    }
  }
  return warnings;
}
function noveltyOf(node, others) {
  const hypotheses = others.filter((item) => item.kind === "hypothesis" && item.id !== node.id);
  if (hypotheses.length === 0) return 1;
  const tokens = tokenize(node.statement);
  let max = 0;
  for (const other of hypotheses) {
    const score = jaccard(tokens, tokenize(other.statement));
    if (score > max) max = score;
  }
  return 1 - max;
}
function cooldownDecay(node, currentStep, cooldownSteps) {
  if (node.last_selected_step === null) return 1;
  return clamp((currentStep - node.last_selected_step) / cooldownSteps, 0, 1);
}
function scoreHypothesis(node, allNodes, currentStep, config) {
  const stats = regionStats(allNodes);
  const region = stats.get(node.region) ?? { total: 0, resolved: 0, saturation: 0 };
  const novelty = noveltyOf(node, allNodes);
  const eig = binaryEntropy(node.confidence);
  const feasibility = clampUnit(node.feasibility);
  const relevance = clampUnit(node.relevance);
  const cooldown_decay = cooldownDecay(node, currentStep, config.cooldownSteps);
  const region_saturation = region.saturation;
  const score = novelty * eig * feasibility * relevance * cooldown_decay * (1 - region_saturation);
  return {
    novelty: round12(novelty),
    eig: round12(eig),
    feasibility: round12(feasibility),
    relevance: round12(relevance),
    cooldown_decay: round12(cooldown_decay),
    region_saturation: round12(region_saturation),
    score: round12(score),
    mmr: round12(score)
  };
}
function selectQueue(nodes, currentStep, etag, config, topK) {
  const candidates = nodes.filter((node) => node.kind === "hypothesis" && node.status !== "blocked");
  const scored = candidates.map((node) => ({
    node,
    breakdown: scoreHypothesis(node, nodes, currentStep, config),
    tokens: tokenize(node.statement)
  }));
  const selected = [];
  const selectedTokens = [];
  const regionCounts = /* @__PURE__ */ new Map();
  const remaining = [...scored];
  while (selected.length < topK && remaining.length > 0) {
    let bestIndex = -1;
    let bestMmr = Number.NEGATIVE_INFINITY;
    let bestId = "";
    for (let i = 0; i < remaining.length; i += 1) {
      const candidate = remaining[i];
      const regionCount = regionCounts.get(candidate.node.region) ?? 0;
      if (regionCount >= config.regionCap) continue;
      let maxJ = 0;
      for (const tokens of selectedTokens) {
        const value = jaccard(candidate.tokens, tokens);
        if (value > maxJ) maxJ = value;
      }
      const mmr = config.mmrLambda * candidate.breakdown.score - (1 - config.mmrLambda) * maxJ;
      if (mmr > bestMmr + 1e-15 || Math.abs(mmr - bestMmr) <= 1e-15 && (bestIndex === -1 || candidate.node.id < bestId)) {
        bestMmr = mmr;
        bestIndex = i;
        bestId = candidate.node.id;
      }
    }
    if (bestIndex === -1) break;
    const chosen = remaining.splice(bestIndex, 1)[0];
    regionCounts.set(chosen.node.region, (regionCounts.get(chosen.node.region) ?? 0) + 1);
    selectedTokens.push(chosen.tokens);
    selected.push({
      id: chosen.node.id,
      statement: chosen.node.statement,
      region: chosen.node.region,
      confidence: chosen.node.confidence,
      status: chosen.node.status,
      breakdown: { ...chosen.breakdown, mmr: round12(bestMmr) }
    });
  }
  return {
    items: selected,
    warnings: saturationWarnings(nodes),
    etag,
    step: currentStep
  };
}

// src/types.ts
var DEFAULT_CONFIG = {
  attenuation: 0.35,
  cooldownSteps: 5,
  mmrLambda: 0.7,
  regionCap: 3,
  sourceDamping: "reciprocal",
  sourceAttenuation: 0.5
};
var EMPTY_ETAG_SEED = "hgr.genesis.v1";

// src/engine.ts
function cloneConfig(config) {
  return {
    attenuation: clampAttenuation(config?.attenuation ?? DEFAULT_CONFIG.attenuation),
    cooldownSteps: config?.cooldownSteps ?? DEFAULT_CONFIG.cooldownSteps,
    mmrLambda: config?.mmrLambda ?? DEFAULT_CONFIG.mmrLambda,
    regionCap: config?.regionCap ?? DEFAULT_CONFIG.regionCap,
    sourceDamping: config?.sourceDamping ?? DEFAULT_CONFIG.sourceDamping,
    sourceAttenuation: config?.sourceAttenuation ?? DEFAULT_CONFIG.sourceAttenuation
  };
}
function emptyRaw(partial) {
  return {
    ...partial,
    evidence: partial.evidence ?? [],
    last_selected_step: partial.last_selected_step ?? null
  };
}
function toGraphNode(raw) {
  return {
    id: raw.id,
    kind: raw.kind,
    statement: raw.statement,
    region: raw.region,
    prior: raw.prior,
    confidence: raw.prior,
    status: "open",
    parents: [...raw.parents],
    assumptions: [...raw.assumptions],
    predictions: raw.predictions.map((item) => ({ ...item })),
    evidence: raw.evidence.map((item) => ({ ...item })),
    blocked_by: [],
    created_step: raw.created_step,
    last_selected_step: raw.last_selected_step,
    feasibility: raw.feasibility,
    relevance: raw.relevance
  };
}
function makeNodeId(kind, statement, region, step, seq) {
  const prefix = kind === "assumption" ? "a" : "h";
  return `${prefix}_${canonicalSha256({ kind, statement, region, step, seq }).slice(0, 16)}`;
}
function makeEvidenceId(target, content_hash, source_id, step) {
  return `e_${canonicalSha256({ target, content_hash, source_id, step }).slice(0, 16)}`;
}
function makeFlagId(target, reason, provenance, step) {
  return `f_${canonicalSha256({ target, reason, provenance, step }).slice(0, 16)}`;
}
function commitId(commit) {
  return canonicalSha256({
    parent: commit.parent,
    merge_parent: commit.merge_parent,
    branch: commit.branch,
    step: commit.step,
    seq: commit.seq,
    events: commit.events
  });
}
var HypothesisGraphRuntime = class _HypothesisGraphRuntime {
  commits = [];
  commitIndex = /* @__PURE__ */ new Map();
  branches = /* @__PURE__ */ new Map();
  currentBranch = "main";
  config;
  step = 0;
  seq = 0;
  constructor(config) {
    this.config = cloneConfig(config);
    this.branches.set("main", { name: "main", head: null, discarded: false });
  }
  static fromSnapshot(snapshot) {
    const runtime = new _HypothesisGraphRuntime(snapshot.config);
    runtime.currentBranch = snapshot.currentBranch;
    runtime.step = snapshot.step;
    runtime.seq = snapshot.seq;
    runtime.commits = snapshot.commits.map((commit) => ({
      ...commit,
      events: commit.events.map((event) => structuredClone(event))
    }));
    runtime.commitIndex = new Map(runtime.commits.map((commit) => [commit.id, commit]));
    runtime.branches = new Map(
      snapshot.branches.map((branch) => [branch.name, { name: branch.name, head: branch.head, discarded: branch.discarded }])
    );
    if (!runtime.branches.has("main")) {
      runtime.branches.set("main", { name: "main", head: null, discarded: false });
    }
    return runtime;
  }
  etag(branch = this.currentBranch) {
    const state = this.requireBranch(branch);
    if (state.head === null) {
      return canonicalSha256({ seed: EMPTY_ETAG_SEED, branch, head: null });
    }
    return canonicalSha256({ branch, head: state.head });
  }
  snapshot(branch = this.currentBranch) {
    const derived = this.view(branch);
    return {
      schema: "hgr.snapshot.v1",
      currentBranch: this.currentBranch,
      step: this.step,
      seq: this.seq,
      config: { ...this.config },
      branches: this.branchRecords(),
      commits: this.commits.map((commit) => structuredClone(commit)),
      nodes: derived.nodes,
      critic_flags: derived.flags,
      contradictions: derived.contradictions,
      etag: this.etag(branch)
    };
  }
  view(branch = this.currentBranch) {
    const materialized = this.materialize(branch);
    const derived = deriveGraph(
      [...materialized.nodes.values()].map(toGraphNode),
      materialized.flags,
      this.config
    );
    return {
      nodes: derived.nodes,
      flags: materialized.flags,
      contradictions: derived.contradictions,
      dampingByTarget: derived.dampingByTarget,
      step: materialized.step
    };
  }
  getNode(id, branch = this.currentBranch) {
    return this.view(branch).nodes.find((node) => node.id === id);
  }
  proposeHypothesis(input) {
    const branch = input.branch ?? this.currentBranch;
    this.assertMutable(branch, input.expected_etag);
    const materialized = this.materialize(branch);
    const kind = input.kind ?? "hypothesis";
    const statement = input.statement.trim();
    if (statement.length === 0) throw new InputValidationError("statement must be a non-empty string");
    const region = input.region.trim();
    if (region.length === 0) throw new InputValidationError("region must be a non-empty string");
    const nextSeq = this.seq + 1;
    const nextStep = this.step + 1;
    const id = input.id ?? makeNodeId(kind, statement, region, nextStep, nextSeq);
    const parents = sortStrings(input.parents ?? []);
    const assumptions = sortStrings(input.assumptions ?? []);
    const existing = materialized.nodes.get(id);
    if (existing !== void 0) {
      this.assertParentsExist(materialized, parents);
      this.assertAssumptionsExist(materialized, assumptions);
      const mergedParents = sortStrings([.../* @__PURE__ */ new Set([...existing.parents, ...parents])]);
      this.assertNoCycle(materialized, id, mergedParents);
      const events = [];
      const addedParents = parents.filter((parent) => !existing.parents.includes(parent));
      if (addedParents.length > 0) {
        events.push({ type: "add_parents", id, parents: addedParents });
      }
      if (events.length === 0) {
        return { id, nearest: this.nearestHypotheses(materialized, existing.statement, id), etag: this.etag(branch), created: false };
      }
      this.appendCommit(branch, events);
      return { id, nearest: this.nearestHypotheses(this.materialize(branch), existing.statement, id), etag: this.etag(branch), created: false };
    }
    if (parents.includes(id)) throw new CycleError([id, id]);
    this.assertParentsExist(materialized, parents);
    this.assertAssumptionsExist(materialized, assumptions);
    this.assertNoCycle(materialized, id, parents);
    const event = {
      type: "propose",
      id,
      kind,
      statement,
      region,
      prior: clampPrior(input.prior ?? 0.5),
      parents,
      assumptions,
      predictions: (input.predictions ?? []).map((item) => ({ key: item.key, expectedValue: item.expectedValue })),
      feasibility: clampUnit(input.feasibility ?? 0.5),
      relevance: clampUnit(input.relevance ?? 1)
    };
    this.appendCommit(branch, [event]);
    const after = this.materialize(branch);
    return {
      id,
      nearest: this.nearestHypotheses(after, statement, id),
      etag: this.etag(branch),
      created: true
    };
  }
  addParents(id, parents, meta = {}) {
    const branch = meta.branch ?? this.currentBranch;
    this.assertMutable(branch, meta.expected_etag);
    const materialized = this.materialize(branch);
    const node = materialized.nodes.get(id);
    if (node === void 0) throw new GraphError("NOT_FOUND", `Unknown node ${id}`);
    const unique = sortStrings([...new Set(parents)]);
    this.assertParentsExist(materialized, unique);
    const merged = sortStrings([.../* @__PURE__ */ new Set([...node.parents, ...unique])]);
    this.assertNoCycle(materialized, id, merged);
    const added = unique.filter((parent) => !node.parents.includes(parent));
    if (added.length === 0) return { etag: this.etag(branch) };
    this.appendCommit(branch, [{ type: "add_parents", id, parents: added }]);
    return { etag: this.etag(branch) };
  }
  attachEvidence(input) {
    const branch = input.branch ?? this.currentBranch;
    this.assertMutable(branch, input.expected_etag);
    const before = this.view(branch);
    const materialized = this.materialize(branch);
    const node = materialized.nodes.get(input.target);
    if (node === void 0) throw new GraphError("NOT_FOUND", `Unknown node ${input.target}`);
    if (input.weight <= 0) throw new InputValidationError("weight must be > 0");
    if (input.reliability < 0 || input.reliability > 1) throw new InputValidationError("reliability must be in [0, 1]");
    if (input.content_hash.trim().length === 0) throw new InputValidationError("content_hash must be a non-empty string");
    if (input.source_id.trim().length === 0) throw new InputValidationError("source_id must be a non-empty string");
    const duplicate = node.evidence.find((item) => item.content_hash === input.content_hash);
    if (duplicate !== void 0) {
      return {
        etag: this.etag(branch),
        deduplicated: true,
        damping: before.dampingByTarget[input.target] ?? [],
        deltas: [],
        new_contradictions: []
      };
    }
    const nextStep = this.step + 1;
    const evidence = {
      id: makeEvidenceId(input.target, input.content_hash, input.source_id, nextStep),
      polarity: input.polarity,
      weight: input.weight,
      reliability: input.reliability,
      source_id: input.source_id,
      content_hash: input.content_hash,
      provenance: input.provenance,
      step: nextStep
    };
    this.appendCommit(branch, [{ type: "attach_evidence", target: input.target, evidence }]);
    const after = this.view(branch);
    const beforeMap = new Map(before.nodes.map((item) => [item.id, item]));
    const deltas = after.nodes.filter((item) => {
      const prev = beforeMap.get(item.id);
      return prev !== void 0 && (prev.confidence !== item.confidence || prev.status !== item.status);
    }).map((item) => {
      const prev = beforeMap.get(item.id);
      return {
        id: item.id,
        confidence_before: prev.confidence,
        confidence_after: item.confidence,
        status_before: prev.status,
        status_after: item.status
      };
    });
    const beforeIds = new Set(before.contradictions.map((item) => item.id));
    return {
      etag: this.etag(branch),
      deduplicated: false,
      damping: after.dampingByTarget[input.target] ?? [],
      deltas,
      new_contradictions: after.contradictions.filter((item) => !beforeIds.has(item.id))
    };
  }
  flagContradiction(input) {
    const branch = input.branch ?? this.currentBranch;
    this.assertMutable(branch, input.expected_etag);
    const materialized = this.materialize(branch);
    if (!materialized.nodes.has(input.target)) throw new GraphError("NOT_FOUND", `Unknown node ${input.target}`);
    if (input.reason.trim().length === 0) throw new InputValidationError("reason must be a non-empty string");
    const nextStep = this.step + 1;
    const flag2 = {
      id: makeFlagId(input.target, input.reason, input.provenance, nextStep),
      target: input.target,
      reason: input.reason,
      source_id: input.source_id ?? "critic",
      provenance: input.provenance,
      step: nextStep
    };
    this.appendCommit(branch, [{ type: "flag_contradiction", flag: flag2 }]);
    return { id: flag2.id, etag: this.etag(branch) };
  }
  getExplorationQueue(input = {}) {
    const branch = input.branch ?? this.currentBranch;
    if (input.markSelected === true) {
      this.assertMutable(branch, input.expected_etag);
    } else if (input.expected_etag !== void 0 && input.expected_etag !== this.etag(branch)) {
      throw new EtagConflictError(input.expected_etag, this.etag(branch));
    }
    const view = this.view(branch);
    const queue2 = selectQueue(view.nodes, this.step, this.etag(branch), this.config, input.topK ?? 5);
    if (input.markSelected === true && queue2.items.length > 0) {
      this.appendCommit(branch, [{ type: "mark_selected", ids: queue2.items.map((item) => item.id) }]);
      return { ...queue2, etag: this.etag(branch), step: this.step };
    }
    return queue2;
  }
  synthesizeFrontier(meta = {}) {
    const branch = meta.branch ?? this.currentBranch;
    if (meta.expected_etag !== void 0 && meta.expected_etag !== this.etag(branch)) {
      throw new EtagConflictError(meta.expected_etag, this.etag(branch));
    }
    const view = this.view(branch);
    const hypotheses = view.nodes.filter((node) => node.kind === "hypothesis");
    return {
      supported: hypotheses.filter((node) => node.status === "supported"),
      open: hypotheses.filter((node) => node.status === "open"),
      weakened: hypotheses.filter((node) => node.status === "weakened"),
      blocked: hypotheses.filter((node) => node.status === "blocked"),
      assumptions: view.nodes.filter((node) => node.kind === "assumption"),
      contradictions: view.contradictions,
      saturated_regions: selectQueue(view.nodes, this.step, this.etag(branch), this.config, 0).warnings,
      provenance: view.nodes.map((node) => ({
        id: node.id,
        statement: node.statement,
        evidence: node.evidence,
        critic_flags: view.flags.filter((flag2) => flag2.target === node.id)
      })),
      etag: this.etag(branch),
      step: this.step
    };
  }
  branch(name, fromBranch, meta = {}) {
    if (name.trim().length === 0) throw new InputValidationError("branch name must be non-empty");
    if (this.branches.has(name)) throw new GraphError("BRANCH_EXISTS", `Branch ${name} already exists`);
    const source = this.requireBranch(fromBranch);
    if (meta.expected_etag !== void 0 && meta.expected_etag !== this.etag(fromBranch)) {
      throw new EtagConflictError(meta.expected_etag, this.etag(fromBranch));
    }
    this.branches.set(name, { name, head: source.head, discarded: false });
    this.appendCommit(name, [{ type: "branch", name, fromBranch, head: source.head }], { skipStep: true, parentOverride: source.head });
    return { action: "branch", name, fromBranch, etag: this.etag(name) };
  }
  merge(fromBranch, intoBranch, meta = {}) {
    this.assertMutable(intoBranch, meta.expected_etag);
    const from = this.requireBranch(fromBranch);
    const into = this.requireBranch(intoBranch);
    const ancestor = this.commonAncestor(from.head, into.head);
    const fromCommits = this.uniqueCommits(from.head, ancestor);
    const intoCommits = this.uniqueCommits(into.head, ancestor);
    const fromEvents = fromCommits.flatMap((commit2) => commit2.events.filter((event) => event.type !== "branch" && event.type !== "discard"));
    const intoEvents = intoCommits.flatMap((commit2) => commit2.events.filter((event) => event.type !== "branch" && event.type !== "discard"));
    const conflicts = this.detectConflicts(fromEvents, intoEvents);
    if (conflicts.length > 0) {
      return { action: "merge", merged: false, conflicts };
    }
    if (fromEvents.length === 0) {
      return { action: "merge", merged: true, commit: into.head ?? "", etag: this.etag(intoBranch), applied: 0 };
    }
    this.previewEvents(intoBranch, fromEvents);
    const commit = this.appendCommit(intoBranch, fromEvents, { mergeParent: from.head });
    return { action: "merge", merged: true, commit: commit.id, etag: this.etag(intoBranch), applied: fromEvents.length };
  }
  discard(name, meta = {}) {
    const branch = this.requireBranch(name);
    if (meta.expected_etag !== void 0 && meta.expected_etag !== this.etag(name)) {
      throw new EtagConflictError(meta.expected_etag, this.etag(name));
    }
    if (branch.discarded) return { action: "discard", name, etag: this.etag(name) };
    branch.discarded = true;
    this.appendCommit(name, [{ type: "discard", name }], { skipStep: true, allowDiscarded: true });
    return { action: "discard", name, etag: this.etag(name) };
  }
  diff(branchA, branchB) {
    const a = this.requireBranch(branchA);
    const b = this.requireBranch(branchB);
    const reachA = this.reachable(a.head);
    const reachB = this.reachable(b.head);
    const onlyA = this.commits.filter((commit) => reachA.has(commit.id) && !reachB.has(commit.id));
    const onlyB = this.commits.filter((commit) => reachB.has(commit.id) && !reachA.has(commit.id));
    return { action: "diff", onlyA, onlyB };
  }
  branchOrMerge(input) {
    switch (input.action) {
      case "branch":
        return this.branch(input.name, input.fromBranch, input);
      case "merge":
        return this.merge(input.fromBranch, input.intoBranch, input);
      case "discard":
        return this.discard(input.name, input);
      case "diff":
        return this.diff(input.branchA, input.branchB);
      default: {
        const exhaustive = input;
        throw new InputValidationError(`Unknown branch action ${String(exhaustive)}`);
      }
    }
  }
  branchRecords() {
    return [...this.branches.values()].map((branch) => ({ name: branch.name, head: branch.head, discarded: branch.discarded })).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  }
  requireBranch(name) {
    const branch = this.branches.get(name);
    if (branch === void 0) throw new GraphError("UNKNOWN_BRANCH", `Unknown branch ${name}`);
    return branch;
  }
  assertMutable(branch, expected_etag) {
    const state = this.requireBranch(branch);
    if (state.discarded) throw new GraphError("BRANCH_DISCARDED", `Branch ${branch} is discarded`);
    if (expected_etag !== void 0 && expected_etag !== this.etag(branch)) {
      throw new EtagConflictError(expected_etag, this.etag(branch));
    }
  }
  materialize(branch) {
    const state = this.requireBranch(branch);
    const nodes = /* @__PURE__ */ new Map();
    const flags = [];
    let step = 0;
    const order = this.causalCommits(state.head);
    for (const commit of order) {
      step = Math.max(step, commit.step);
      for (const event of commit.events) {
        this.applyEvent(nodes, flags, event, commit.step);
      }
    }
    return { nodes, flags, step };
  }
  applyEvent(nodes, flags, event, step) {
    switch (event.type) {
      case "propose": {
        nodes.set(
          event.id,
          emptyRaw({
            id: event.id,
            kind: event.kind,
            statement: event.statement,
            region: event.region,
            prior: event.prior,
            parents: [...event.parents],
            assumptions: [...event.assumptions],
            predictions: event.predictions.map((item) => ({ ...item })),
            created_step: step,
            feasibility: event.feasibility,
            relevance: event.relevance
          })
        );
        return;
      }
      case "add_parents": {
        const node = nodes.get(event.id);
        if (node === void 0) throw new GraphError("NOT_FOUND", `Unknown node ${event.id}`);
        node.parents = sortStrings([.../* @__PURE__ */ new Set([...node.parents, ...event.parents])]);
        return;
      }
      case "attach_evidence": {
        const node = nodes.get(event.target);
        if (node === void 0) throw new GraphError("NOT_FOUND", `Unknown node ${event.target}`);
        if (!node.evidence.some((item) => item.content_hash === event.evidence.content_hash)) {
          node.evidence.push({ ...event.evidence });
        }
        return;
      }
      case "flag_contradiction": {
        if (!flags.some((flag2) => flag2.id === event.flag.id)) flags.push({ ...event.flag });
        return;
      }
      case "mark_selected": {
        for (const id of event.ids) {
          const node = nodes.get(id);
          if (node !== void 0) node.last_selected_step = step;
        }
        return;
      }
      case "branch":
      case "discard":
        return;
      default: {
        const exhaustive = event;
        throw new Error(`Unknown event ${String(exhaustive)}`);
      }
    }
  }
  causalCommits(head) {
    const ids = this.reachable(head);
    return this.commits.filter((commit) => ids.has(commit.id)).sort((a, b) => a.seq - b.seq);
  }
  reachable(head) {
    const seen = /* @__PURE__ */ new Set();
    const stack = head === null ? [] : [head];
    while (stack.length > 0) {
      const id = stack.pop();
      if (seen.has(id)) continue;
      seen.add(id);
      const commit = this.commitIndex.get(id);
      if (commit === void 0) continue;
      if (commit.parent !== null) stack.push(commit.parent);
      if (commit.merge_parent !== null) stack.push(commit.merge_parent);
    }
    return seen;
  }
  commonAncestor(a, b) {
    if (a === null || b === null) return null;
    const reachA = this.reachable(a);
    let cursor = b;
    const seen = /* @__PURE__ */ new Set();
    while (cursor !== null && !seen.has(cursor)) {
      if (reachA.has(cursor)) return cursor;
      seen.add(cursor);
      const commit = this.commitIndex.get(cursor);
      cursor = commit?.parent ?? null;
    }
    const reachB = this.reachable(b);
    cursor = a;
    seen.clear();
    while (cursor !== null && !seen.has(cursor)) {
      if (reachB.has(cursor)) return cursor;
      seen.add(cursor);
      const commit = this.commitIndex.get(cursor);
      cursor = commit?.parent ?? null;
    }
    return null;
  }
  uniqueCommits(head, ancestor) {
    const reach = this.reachable(head);
    const base = this.reachable(ancestor);
    return this.commits.filter((commit) => reach.has(commit.id) && !base.has(commit.id)).sort((a, b) => a.seq - b.seq);
  }
  eventTargets(event) {
    switch (event.type) {
      case "propose":
        return [event.id, ...event.parents, ...event.assumptions];
      case "add_parents":
        return [event.id, ...event.parents];
      case "attach_evidence":
        return [event.target];
      case "flag_contradiction":
        return [event.flag.target];
      case "mark_selected":
        return [...event.ids];
      case "branch":
      case "discard":
        return [];
      default: {
        const exhaustive = event;
        throw new Error(`Unknown event ${String(exhaustive)}`);
      }
    }
  }
  detectConflicts(fromEvents, intoEvents) {
    const fromByTarget = /* @__PURE__ */ new Map();
    const intoByTarget = /* @__PURE__ */ new Map();
    for (const event of fromEvents) {
      for (const target of this.eventTargets(event)) {
        const list = fromByTarget.get(target) ?? [];
        list.push(event);
        fromByTarget.set(target, list);
      }
    }
    for (const event of intoEvents) {
      for (const target of this.eventTargets(event)) {
        const list = intoByTarget.get(target) ?? [];
        list.push(event);
        intoByTarget.set(target, list);
      }
    }
    const conflicts = [];
    for (const target of sortStrings([...fromByTarget.keys()])) {
      const into = intoByTarget.get(target);
      if (into === void 0) continue;
      const from = fromByTarget.get(target) ?? [];
      if (canonicalJson(from) !== canonicalJson(into)) {
        conflicts.push({ target, fromEvents: from, intoEvents: into });
      }
    }
    return conflicts;
  }
  previewEvents(branch, events) {
    const materialized = this.materialize(branch);
    const nodes = new Map([...materialized.nodes.entries()].map(([id, node]) => [id, { ...node, parents: [...node.parents], evidence: [...node.evidence] }]));
    const flags = [...materialized.flags];
    for (const event of events) {
      this.applyEvent(nodes, flags, event, this.step + 1);
      if (event.type === "propose" || event.type === "add_parents") {
        const id = event.type === "propose" ? event.id : event.id;
        const node = nodes.get(id);
        if (node !== void 0) this.assertNoCycle({ nodes, flags, step: this.step }, id, node.parents);
      }
    }
  }
  appendCommit(branch, events, options = {}) {
    const state = this.requireBranch(branch);
    if (state.discarded && options.allowDiscarded !== true) {
      throw new GraphError("BRANCH_DISCARDED", `Branch ${branch} is discarded`);
    }
    if (options.skipStep !== true) this.step += 1;
    this.seq += 1;
    const draft = {
      parent: options.parentOverride !== void 0 ? options.parentOverride : state.head,
      merge_parent: options.mergeParent ?? null,
      branch,
      step: this.step,
      seq: this.seq,
      events
    };
    const commit = { ...draft, id: commitId(draft) };
    this.commits.push(commit);
    this.commitIndex.set(commit.id, commit);
    state.head = commit.id;
    return commit;
  }
  assertParentsExist(materialized, parents) {
    for (const parent of parents) {
      if (!materialized.nodes.has(parent)) throw new GraphError("NOT_FOUND", `Unknown parent ${parent}`);
    }
  }
  assertAssumptionsExist(materialized, assumptions) {
    for (const assumption of assumptions) {
      const node = materialized.nodes.get(assumption);
      if (node === void 0) throw new GraphError("NOT_FOUND", `Unknown assumption ${assumption}`);
      if (node.kind !== "assumption") throw new GraphError("NOT_ASSUMPTION", `${assumption} is not an assumption`);
    }
  }
  assertNoCycle(materialized, id, parents) {
    const probe = /* @__PURE__ */ new Map();
    for (const node of materialized.nodes.values()) {
      probe.set(node.id, { parents: node.id === id ? parents : node.parents });
    }
    if (!probe.has(id)) probe.set(id, { parents });
    if (parents.includes(id)) throw new CycleError([id, id]);
    const cycle = findCycle(probe, id);
    if (cycle !== null) throw new CycleError(cycle);
  }
  nearestHypotheses(materialized, statement, excludeId) {
    const tokens = tokenize(statement);
    const scored = [];
    for (const node of materialized.nodes.values()) {
      if (node.kind !== "hypothesis" || node.id === excludeId) continue;
      scored.push({ id: node.id, jaccard: jaccard(tokens, tokenize(node.statement)) });
    }
    scored.sort((a, b) => b.jaccard - a.jaccard || (a.id < b.id ? -1 : 1));
    return scored.slice(0, 5);
  }
};

// src/validate.ts
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function requireRecord(value, label) {
  if (!isRecord(value)) throw new InputValidationError(`${label} must be an object`);
  return value;
}
function requireString(value, label) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new InputValidationError(`${label} must be a non-empty string`);
  }
  return value;
}
function optionalString(value, label) {
  if (value === void 0) return void 0;
  if (typeof value !== "string") throw new InputValidationError(`${label} must be a string`);
  return value;
}
function requireNumber(value, label) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new InputValidationError(`${label} must be a finite number`);
  }
  return value;
}
function optionalNumber(value, label) {
  if (value === void 0) return void 0;
  return requireNumber(value, label);
}
function optionalBoolean(value, label) {
  if (value === void 0) return void 0;
  if (typeof value !== "boolean") throw new InputValidationError(`${label} must be a boolean`);
  return value;
}
function optionalStringArray(value, label) {
  if (value === void 0) return void 0;
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new InputValidationError(`${label} must be an array of strings`);
  }
  return value;
}
function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new InputValidationError("Input is not valid JSON");
  }
}
function assertSnapshot(value) {
  const record = requireRecord(value, "state");
  if (record["schema"] !== "hgr.snapshot.v1") {
    throw new InputValidationError("state.schema must be hgr.snapshot.v1");
  }
  if (!Array.isArray(record["commits"]) || !Array.isArray(record["branches"])) {
    throw new InputValidationError("state must include commits and branches arrays");
  }
  return value;
}
var OPS = /* @__PURE__ */ new Set([
  "propose_hypothesis",
  "attach_evidence",
  "flag_contradiction",
  "get_exploration_queue",
  "branch_or_merge",
  "synthesize_frontier",
  "add_parents"
]);
function parseOperations(value) {
  if (!Array.isArray(value)) throw new InputValidationError("operations must be an array");
  return value.map((item, index) => {
    const record = requireRecord(item, `operations[${index}]`);
    const op = record["op"];
    if (typeof op !== "string" || !OPS.has(op)) {
      throw new InputValidationError(`operations[${index}].op is missing or unknown`);
    }
    const args = record["args"] === void 0 ? omitOp(record) : requireRecord(record["args"], `operations[${index}].args`);
    switch (op) {
      case "propose_hypothesis":
        return { op, args };
      case "attach_evidence":
        return { op, args };
      case "flag_contradiction":
        return { op, args };
      case "get_exploration_queue":
        return { op, args };
      case "branch_or_merge":
        return { op, args };
      case "synthesize_frontier":
        return { op, args };
      case "add_parents":
        return { op, args };
      default:
        throw new InputValidationError(`operations[${index}].op is missing or unknown`);
    }
  });
}
function omitOp(record) {
  const args = {};
  for (const [key, value] of Object.entries(record)) {
    if (key !== "op") args[key] = value;
  }
  return args;
}
function parseStepRequest(value) {
  const record = requireRecord(value, "input");
  if (record["operations"] === void 0) {
    throw new InputValidationError("operations is required");
  }
  const request = {
    operations: parseOperations(record["operations"])
  };
  if (record["state"] !== void 0 && record["state"] !== null) {
    request.state = assertSnapshot(record["state"]);
  }
  if (record["returnQueue"] !== void 0) {
    const queue2 = requireRecord(record["returnQueue"], "returnQueue");
    const parsed = {};
    const topK = optionalNumber(queue2["topK"], "returnQueue.topK");
    const markSelected = optionalBoolean(queue2["markSelected"], "returnQueue.markSelected");
    if (topK !== void 0) parsed.topK = topK;
    if (markSelected !== void 0) parsed.markSelected = markSelected;
    request.returnQueue = parsed;
  }
  if (record["returnFrontier"] !== void 0) {
    if (typeof record["returnFrontier"] !== "boolean") {
      throw new InputValidationError("returnFrontier must be a boolean");
    }
    request.returnFrontier = record["returnFrontier"];
  }
  return request;
}

// src/tools.ts
function mutationMeta(args) {
  const meta = {};
  const expected = optionalString(args["expected_etag"], "expected_etag");
  const branch = optionalString(args["branch"], "branch");
  if (expected !== void 0) meta.expected_etag = expected;
  if (branch !== void 0) meta.branch = branch;
  return meta;
}
function parsePredictions(value) {
  if (value === void 0) return void 0;
  if (!Array.isArray(value)) throw new InputValidationError("predictions must be an array");
  return value.map((item, index) => {
    const record = requireRecord(item, `predictions[${index}]`);
    return {
      key: requireString(record["key"], `predictions[${index}].key`),
      expectedValue: requireString(record["expectedValue"], `predictions[${index}].expectedValue`)
    };
  });
}
function parseKind(value) {
  if (value === void 0) return void 0;
  if (value === "hypothesis" || value === "assumption") return value;
  throw new InputValidationError('kind must be "hypothesis" or "assumption"');
}
function parsePolarity(value) {
  if (value === "support" || value === "oppose") return value;
  throw new InputValidationError('polarity must be "support" or "oppose"');
}
function dispatchTool(runtime, name, rawArgs) {
  const args = rawArgs === void 0 ? {} : requireRecord(rawArgs, "arguments");
  try {
    switch (name) {
      case "propose_hypothesis":
        return propose(runtime, args);
      case "attach_evidence":
        return attach(runtime, args);
      case "flag_contradiction":
        return flag(runtime, args);
      case "get_exploration_queue":
        return queue(runtime, args);
      case "branch_or_merge":
        return branchOrMerge(runtime, args);
      case "synthesize_frontier":
        return { ok: true, ...runtime.synthesizeFrontier(mutationMeta(args)) };
      case "add_parents":
        return addParents(runtime, args);
      case "step_hypothesis_graph":
        throw new InputValidationError("step_hypothesis_graph must be invoked through the batch endpoint");
      default:
        throw new InputValidationError(`Unknown tool ${name}`);
    }
  } catch (error) {
    return toolError(error);
  }
}
function propose(runtime, args) {
  const input = {
    statement: requireString(args["statement"], "statement"),
    region: requireString(args["region"], "region"),
    ...mutationMeta(args)
  };
  const id = optionalString(args["id"], "id");
  const kind = parseKind(args["kind"]);
  const prior = optionalNumber(args["prior"], "prior");
  const parents = optionalStringArray(args["parents"], "parents");
  const assumptions = optionalStringArray(args["assumptions"], "assumptions");
  const predictions = parsePredictions(args["predictions"]);
  const feasibility = optionalNumber(args["feasibility"], "feasibility");
  const relevance = optionalNumber(args["relevance"], "relevance");
  if (id !== void 0) input.id = id;
  if (kind !== void 0) input.kind = kind;
  if (prior !== void 0) input.prior = prior;
  if (parents !== void 0) input.parents = parents;
  if (assumptions !== void 0) input.assumptions = assumptions;
  if (predictions !== void 0) input.predictions = predictions;
  if (feasibility !== void 0) input.feasibility = feasibility;
  if (relevance !== void 0) input.relevance = relevance;
  return { ok: true, ...runtime.proposeHypothesis(input) };
}
function attach(runtime, args) {
  return {
    ok: true,
    ...runtime.attachEvidence({
      target: requireString(args["target"], "target"),
      polarity: parsePolarity(args["polarity"]),
      weight: requireNumber(args["weight"], "weight"),
      reliability: requireNumber(args["reliability"], "reliability"),
      source_id: requireString(args["source_id"], "source_id"),
      content_hash: requireString(args["content_hash"], "content_hash"),
      provenance: optionalString(args["provenance"], "provenance") ?? "",
      ...mutationMeta(args)
    })
  };
}
function flag(runtime, args) {
  const input = {
    target: requireString(args["target"], "target"),
    reason: requireString(args["reason"], "reason"),
    provenance: requireString(args["provenance"], "provenance"),
    ...mutationMeta(args)
  };
  const source_id = optionalString(args["source_id"], "source_id");
  if (source_id !== void 0) input.source_id = source_id;
  return { ok: true, ...runtime.flagContradiction(input) };
}
function queue(runtime, args) {
  const input = {
    ...mutationMeta(args)
  };
  const topK = optionalNumber(args["topK"], "topK");
  const markSelected = optionalBoolean(args["markSelected"], "markSelected");
  if (topK !== void 0) input.topK = topK;
  if (markSelected !== void 0) input.markSelected = markSelected;
  return { ok: true, ...runtime.getExplorationQueue(input) };
}
function addParents(runtime, args) {
  const parents = optionalStringArray(args["parents"], "parents");
  if (parents === void 0) throw new InputValidationError("parents is required");
  return {
    ok: true,
    ...runtime.addParents(requireString(args["id"], "id"), parents, mutationMeta(args))
  };
}
function branchOrMerge(runtime, args) {
  const action = requireString(args["action"], "action");
  const meta = mutationMeta(args);
  switch (action) {
    case "branch":
      return {
        ok: true,
        ...runtime.branchOrMerge({
          action: "branch",
          name: requireString(args["name"], "name"),
          fromBranch: requireString(args["fromBranch"], "fromBranch"),
          ...meta
        })
      };
    case "merge":
      return {
        ok: true,
        ...runtime.branchOrMerge({
          action: "merge",
          fromBranch: requireString(args["fromBranch"], "fromBranch"),
          intoBranch: requireString(args["intoBranch"], "intoBranch"),
          ...meta
        })
      };
    case "discard":
      return {
        ok: true,
        ...runtime.branchOrMerge({
          action: "discard",
          name: requireString(args["name"], "name"),
          ...meta
        })
      };
    case "diff":
      return {
        ok: true,
        ...runtime.branchOrMerge({
          action: "diff",
          branchA: requireString(args["branchA"], "branchA"),
          branchB: requireString(args["branchB"], "branchB")
        })
      };
    default:
      throw new InputValidationError('action must be "branch", "merge", "discard", or "diff"');
  }
}
function toolError(error) {
  if (error instanceof CycleError) {
    return { ok: false, error: "CYCLE", message: error.message, cycle: [...error.cycle] };
  }
  if (error instanceof EtagConflictError) {
    return {
      ok: false,
      error: "ETAG_CONFLICT",
      expected_etag: error.expected_etag,
      current_etag: error.current_etag
    };
  }
  if (error instanceof InputValidationError) {
    return { ok: false, error: "INPUT_VALIDATION", message: error.message };
  }
  if (error instanceof GraphError) {
    return { ok: false, error: error.code, message: error.message };
  }
  if (error instanceof Error) {
    return { ok: false, error: "INTERNAL", message: error.message };
  }
  return { ok: false, error: "INTERNAL", message: "Unknown error" };
}
var ROLE_TOOLS = [
  {
    name: "propose_hypothesis",
    description: "Proposer: create a hypothesis or assumption node and return nearest existing hypotheses.",
    inputSchema: {
      type: "object",
      required: ["statement", "region"],
      properties: {
        statement: { type: "string" },
        region: { type: "string" },
        kind: { type: "string", enum: ["hypothesis", "assumption"] },
        prior: { type: "number" },
        parents: { type: "array", items: { type: "string" } },
        assumptions: { type: "array", items: { type: "string" } },
        predictions: { type: "array" },
        expected_etag: { type: "string" },
        branch: { type: "string" }
      }
    }
  },
  {
    name: "attach_evidence",
    description: "Scout: attach provenance-bearing evidence and return confidence/status deltas.",
    inputSchema: {
      type: "object",
      required: ["target", "polarity", "weight", "reliability", "source_id", "content_hash"],
      properties: {
        target: { type: "string" },
        polarity: { type: "string", enum: ["support", "oppose"] },
        weight: { type: "number" },
        reliability: { type: "number" },
        source_id: { type: "string" },
        content_hash: { type: "string" },
        provenance: { type: "string" },
        expected_etag: { type: "string" }
      }
    }
  },
  {
    name: "flag_contradiction",
    description: "Critic: record an explicit critic_flag contradiction with provenance.",
    inputSchema: {
      type: "object",
      required: ["target", "reason", "provenance"],
      properties: {
        target: { type: "string" },
        reason: { type: "string" },
        provenance: { type: "string" },
        source_id: { type: "string" },
        expected_etag: { type: "string" }
      }
    }
  },
  {
    name: "get_exploration_queue",
    description: "Coordinator: return MMR-diversified ranked hypotheses, score breakdowns, and saturation warnings.",
    inputSchema: {
      type: "object",
      properties: {
        topK: { type: "number" },
        markSelected: { type: "boolean" },
        expected_etag: { type: "string" }
      }
    }
  },
  {
    name: "branch_or_merge",
    description: "Branch Manager: branch, merge, discard, or diff graph histories.",
    inputSchema: {
      type: "object",
      required: ["action"],
      properties: {
        action: { type: "string", enum: ["branch", "merge", "discard", "diff"] }
      }
    }
  },
  {
    name: "synthesize_frontier",
    description: "Synthesizer: summarize supported/open/weakened/blocked hypotheses, contradictions, and provenance.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "step_hypothesis_graph",
    description: "Stateless pay-per-call batch endpoint: apply operations to an optional snapshot and return canonical state.",
    inputSchema: {
      type: "object",
      required: ["operations"],
      properties: {
        state: { type: "object" },
        operations: { type: "array" },
        returnQueue: { type: "object" },
        returnFrontier: { type: "boolean" }
      }
    }
  }
];

// src/step.ts
function stepHypothesisGraph(input) {
  const request = parseStepRequest(input);
  const runtime = request.state === void 0 ? new HypothesisGraphRuntime() : HypothesisGraphRuntime.fromSnapshot(request.state);
  const deltas = [];
  let appliedCount = 0;
  const beforeContradictions = new Set(runtime.view().contradictions.map((item) => item.id));
  for (const operation of request.operations) {
    const result = dispatchTool(runtime, operation.op, operation.args);
    deltas.push({ op: operation.op, result });
    if (result.ok === true) {
      const mutated = operation.op === "propose_hypothesis" || operation.op === "attach_evidence" || operation.op === "flag_contradiction" || operation.op === "add_parents" || operation.op === "get_exploration_queue" && operation.args["markSelected"] === true || operation.op === "branch_or_merge" && (operation.args["action"] === "branch" || operation.args["action"] === "discard" || operation.args["action"] === "merge" && result["merged"] === true);
      if (mutated) appliedCount += 1;
    }
  }
  const view = runtime.view();
  const newContradictions = view.contradictions.filter((item) => !beforeContradictions.has(item.id));
  const output = {
    status: "ok",
    etag: runtime.etag(),
    step: runtime.step,
    appliedCount,
    deltas,
    contradictions: newContradictions,
    state: runtime.snapshot()
  };
  if (request.returnQueue !== void 0) {
    const queueArgs = {};
    if (request.returnQueue.topK !== void 0) queueArgs["topK"] = request.returnQueue.topK;
    if (request.returnQueue.markSelected !== void 0) queueArgs["markSelected"] = request.returnQueue.markSelected;
    output.queue = dispatchTool(runtime, "get_exploration_queue", queueArgs);
  }
  if (request.returnFrontier === true) {
    output.frontier = runtime.synthesizeFrontier();
  }
  output.state = runtime.snapshot();
  output.etag = runtime.etag();
  output.step = runtime.step;
  return output;
}

// src/mcp.ts
function createMcpSession() {
  return { runtime: new HypothesisGraphRuntime() };
}
function handleMcpMessage(session2, message) {
  if (!isRecord(message) || message["jsonrpc"] !== "2.0" || typeof message["method"] !== "string") {
    return {
      jsonrpc: "2.0",
      id: isRecord(message) ? message["id"] ?? null : null,
      error: { code: -32600, message: "Invalid Request" }
    };
  }
  const id = message["id"];
  const method = message["method"];
  const isNotification = id === void 0;
  try {
    const result = dispatchMcp(session2, method, message["params"]);
    if (isNotification) return null;
    return { jsonrpc: "2.0", id, result };
  } catch (error) {
    if (isNotification) return null;
    const errMessage = error instanceof Error ? error.message : "Internal error";
    const code = error instanceof InputValidationError ? -32602 : -32e3;
    return { jsonrpc: "2.0", id: id ?? null, error: { code, message: errMessage } };
  }
}
function dispatchMcp(session2, method, params) {
  switch (method) {
    case "initialize":
      return {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "hypothesis-graph-runtime", version: "0.8.0" }
      };
    case "notifications/initialized":
    case "initialized":
      return {};
    case "ping":
      return {};
    case "tools/list":
      return { tools: ROLE_TOOLS };
    case "tools/call":
      return callTool(session2, params);
    default:
      throw new InputValidationError(`Unknown method ${method}`);
  }
}
function callTool(session2, params) {
  if (!isRecord(params) || typeof params["name"] !== "string") {
    throw new InputValidationError("tools/call requires name");
  }
  const name = params["name"];
  const args = params["arguments"] ?? {};
  if (name === "step_hypothesis_graph") {
    const result2 = stepHypothesisGraph(args);
    if (isRecord(args) && args["state"] === void 0) {
      session2.runtime = HypothesisGraphRuntime.fromSnapshot(result2.state);
    }
    return {
      content: [{ type: "text", text: canonicalJson(result2) }],
      structuredContent: result2
    };
  }
  const result = dispatchTool(session2.runtime, name, args);
  return {
    content: [{ type: "text", text: canonicalJson(result) }],
    structuredContent: result,
    isError: result.ok !== true
  };
}
function encodeNdjson(value) {
  return `${JSON.stringify(value)}
`;
}

// src/mcp-stdio.ts
var session = createMcpSession();
var buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let newline = buffer.indexOf("\n");
  while (newline !== -1) {
    const line = buffer.slice(0, newline).trim();
    buffer = buffer.slice(newline + 1);
    if (line.length > 0) {
      try {
        const message = parseJson(line);
        const response = handleMcpMessage(session, message);
        if (response !== null) process.stdout.write(encodeNdjson(response));
      } catch (error) {
        const errMessage = error instanceof Error ? error.message : "Parse error";
        process.stdout.write(encodeNdjson({ jsonrpc: "2.0", id: null, error: { code: -32700, message: errMessage } }));
      }
    }
    newline = buffer.indexOf("\n");
  }
});
process.stdin.on("end", () => {
  process.exit(0);
});
