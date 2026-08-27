// Unified-System-Jurisdiction-Engine.ts
// Deterministic jurisdiction-resolution engine for Beast System 3.0.
// Maps engines to governance domains, validates jurisdictional fit,
// enforces constitutional invariants, and produces authoritative rulings.

import {
  UnifiedSystemRegistry,
  EngineDeclaration
} from "./Unified-System-Registry-Core";

import {
  ConstitutionalInvariantSet
} from "./Unified-Constitutional-Invariant-Set";

export interface JurisdictionRule {
  id: string;
  domain: string;
  invariants: ReadonlyArray<string>;
  engines: ReadonlyArray<string>;
}

export interface JurisdictionDecision {
  ruleId: string;
  engineId: string;
  domain: string;
  resolved: boolean;
  reason: string;
  timestamp: number;
}

export class JurisdictionEngine {
  private rules = new Map<string, JurisdictionRule>();
  private decisions: JurisdictionDecision[] = [];

  constructor(
    private readonly registry: UnifiedSystemRegistry,
    private readonly invariantSet: ConstitutionalInvariantSet
  ) {}

  registerRule(rule: JurisdictionRule): void {
    if (this.rules.has(rule.id)) {
      throw new Error(`Jurisdiction rule already exists: ${rule.id}`);
    }
    this.rules.set(rule.id, rule);
  }

  listRules(): ReadonlyArray<JurisdictionRule> {
    return Array.from(this.rules.values());
  }

  resolve(engineId: string): JurisdictionDecision {
    const timestamp = Date.now();

    const engine = this.registry.listEngines().find(e => e.id === engineId);
    if (!engine) {
      return {
        ruleId: "",
        engineId,
        domain: "",
        resolved: false,
        reason: `Engine '${engineId}' not found.`,
        timestamp
      };
    }

    const candidate = this.findRuleForEngine(engineId);
    if (!candidate) {
      return {
        ruleId: "",
        engineId,
        domain: "",
        resolved: false,
        reason: `No jurisdiction rule applies to engine '${engineId}'.`,
        timestamp
      };
    }

    try {
      this.invariantSet.assertAll(candidate.invariants);
    } catch (err: any) {
      return {
        ruleId: candidate.id,
        engineId,
        domain: candidate.domain,
        resolved: false,
        reason: `Invariant mismatch: ${err.message}`,
        timestamp
      };
    }

    const decision: JurisdictionDecision = {
      ruleId: candidate.id,
      engineId,
      domain: candidate.domain,
      resolved: true,
      reason: "Jurisdiction successfully resolved.",
      timestamp
    };

    this.decisions.push(decision);
    return decision;
  }

  private findRuleForEngine(engineId: string): JurisdictionRule | undefined {
    return this.listRules().find(r => r.engines.includes(engineId));
  }

  listDecisions(): ReadonlyArray<JurisdictionDecision> {
    return this.decisions;
  }
}

// Example wiring
export function createJurisdictionEngine(
  reg: UnifiedSystemRegistry,
  inv: ConstitutionalInvariantSet
) {
  const engine = new JurisdictionEngine(reg, inv);

  engine.registerRule({
    id: "JURIS.TRAUMA",
    domain: "DOMAIN.WELLBEING",
    invariants: ["INV.TRAUMA.PREVENT", "INV.SAFETY.CORE"],
    engines: ["ENGINE.TRAUMA", "ENGINE.WELLBEING"]
  });

  engine.registerRule({
    id: "JURIS.COMPLIANCE",
    domain: "DOMAIN.COMPLIANCE",
    invariants: ["INV.COMPLIANCE.CORE"],
    engines: ["ENGINE.COMPLIANCE", "ENGINE.AUDIT"]
  });

  return engine;
}
