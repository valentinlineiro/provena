export type { Provenance } from './types.js'

export type { Importer } from './importer.js'

export type {
  EvidenceSource,
  Evidence,
  Capability,
  Experience,
  Project,
  Education,
  Publication,
  Certification,
  Recommendation,
  Person,
  Preferences,
  Capture,
  Identity,
  ScopeLevel,
  ContributionRole,
  Scope,
  Outcome,
  Contribution,
} from './types.js'

export type { Profile } from './profile.js'
export { getEmbeddedProfile } from './profile.js'

export type {
  Projector,
  ResumeExperience,
  ResumeProject,
  ResumeSkill,
  ResumeModel,
  CareerSnapshot,
  RecruiterBriefModel,
} from './projections.js'
export { resumeProjector, recruiterProjector } from './projections.js'

export type { ResumeBuildOptions } from './projections.js'
export { buildResumeModel, topTechnologies } from './projections.js'

export type {
  DecisionContext,
  CVContext,
  CvBudget,
  CVProjection,
  CvIdentity,
  CvExperience,
  CvProject,
  CvEducation,
  CvCertification,
} from './cv-projector.js'
export { cvProjector, buildCvProjection, DEFAULT_CV_BUDGET, EvidenceClass, classifyEvidence, rankAchievements, significantSignals, redundantSummary, experienceContribution, CONTRIBUTION_BUDGET, projectContribution } from './cv-projector.js'

export type { CareerExperience, CareerTimeline, Strength, Gap } from './career.js'
export { deriveStrengths, deriveEvidenceCount, findEvidenceGaps, profileToTimeline } from './career.js'

export type { Renderer } from './renderer.js'

export type { WorkspaceLoader } from './workspace.js'

export { validate, formatValidationErrors } from './validate.js'
export type { ValidationError } from './validate.js'

export type { Verdict, CriterionStatus, SignalStatus, CriterionCheck, SignalMatch, OpportunityEvaluation, ResolvedRequirement, EvidenceSufficiencyAssessment, Transferability, ProfessionalFitProjection, PreferenceDimension, PreferenceStatus, PreferenceAssessment, PersonalFitProjection, Recommendation as OpportunityRecommendation, OpportunityAssessment } from './opportunity.js'
export { evaluateOpportunity, resolveRequirements, evaluateSufficiency, evaluateTransferability, projectProfessionalFit, assessPreferences, projectPersonalFit, computeRecognitionCoverage, isMarketBearingChunk, computeConfidence, applyPolicy, findMatchedRole, APPLY_COVERAGE_THRESHOLD, APPLY_INTERPRETATION_THRESHOLD, ABSTAIN_CONFIDENCE_THRESHOLD, STRONG_FIT_THRESHOLD, ACCEPTABLE_PERSONAL_THRESHOLD } from './opportunity.js'

export type { MarketRequirement, MarketModel } from './market.js'
export { extractMarketRequirements } from './market.js'

export type { MarketBenchmarkResult } from './market-benchmark.js'
export { runMarketRequirementBenchmark } from './market-benchmark.js'

export type { MarketPatternDefinition, MarketKnowledge, IMarketRecognizer } from './market-knowledge.js'
export { DeclarativeMarketRecognizer, composeKnowledge } from './market-knowledge.js'
export { DEFAULT_SOFTWARE_KNOWLEDGE, ADMIN_KNOWLEDGE, MLOPS_KNOWLEDGE, DATA_AGENTIC_KNOWLEDGE } from './default-knowledge.js'
export { SYSTEMS_INFRA_KNOWLEDGE, FINTECH_PLATFORM_KNOWLEDGE, OCCUPATIONAL_CONTEXT_KNOWLEDGE } from './domain-knowledge.js'
export { PROMOTED_OPERATIONAL_KNOWLEDGE } from './promoted-knowledge.js'

export type { OpportunityAssessmentRecord } from './opportunity-assessment-materialization.js'
export { deriveOpportunityDedupeKey, assessOpportunityDescription, formatOpportunityForAssessment } from './opportunity-assessment-materialization.js'

export type { RawOpportunity, OpportunitySourceInput, OpportunitySource, SafeFetchOptions, StoredOpportunity, OpportunityUserDecision, GreenhouseJobItem, AshbyJobItem, LeverJobItem, JobBoardProvider, ParsedJobBoard, BoardOpportunitySource, OpportunityRepository } from './opportunity-source.js'
export { validateSafeUrl, fetchSafeContent, extractJobFromHtml, UrlOpportunitySource, GreenhousePublicSource, AshbyPublicSource, LeverPublicSource, WorkablePublicSource, RecruiteePublicSource, RssFeedSource, parseJobBoardInput, createBoardSource, hashOpportunityKey, MemoryOpportunityRepository, reconcileBoardSync } from './opportunity-source.js'

// ── O2.1: PreferenceSet & Retrieval Port ────────────────────────────────────
export type {
  RoleFamily,
  RoleLevel,
  WorkMode,
  PreferenceStrength,
  WorkModeTarget,
  GeographyTarget,
  LanguageTarget,
  CompensationTarget,
  CompanyRef,
  LocationConstraint,
  PreferenceConstraints,
  PreferenceSet,
} from './preference-set.js'
export { preferenceSetToLegacy } from './compat.js'

export type {
  RetrievalTreatment,
  CandidateOpportunity,
  RetrievalCriteria,
  OpportunitySearchPort,
  RetrievalPolicy,
} from './retrieval.js'
export { DirectRetrievalPolicy } from './retrieval.js'

// ── O2.2: Market Catalog ─────────────────────────────────────────
export type {
  OpportunityId,
  OpportunityPostingId,
  SourceType,
  PostingStatus,
  Opportunity,
  OpportunityPosting,
  MarketModelRecord,
  DecisionStatus,
  UserOpportunityDecision,
  UserOpportunityAssessment,
} from './market-catalog.js'
export { makeOpportunityId, makeOpportunityPostingId, normalizeOpportunityTitle, makePostingDedupeKey } from './market-catalog.js'

// ── O2.3: Market Catalog Persistence Ports ───────────────────────────
export type {
  OpportunityQuery,
  MarketOpportunityRepository,
  MarketPostingRepository,
  MarketModelStore,
} from './market-catalog-ports.js'
export {
  MarketModelVersionConflict,
  MemoryMarketOpportunityRepository,
  MemoryMarketPostingRepository,
  MemoryMarketModelStore,
} from './market-catalog-ports.js'

// ── O2.5A: Market Ingestion Engine ───────────────────────────────────
export type {
  MarketRecognizer,
  IngestionContext,
  IngestResult,
  IngestionRunRecord,
} from './market-ingest.js'
export {
  computeContentHash,
  reconcilePostingStatus,
  reconcileBoardSync as reconcileCatalogBoardSync,
  MarketIngestionEngine,
} from './market-ingest.js'

// ── O2.7: Personalized Assessment & Ranking ─────────────────────────
export type { AssessmentContext } from './opportunity-assessment-engine.js'
export { OpportunityAssessmentEngine } from './opportunity-assessment-engine.js'

export type { RankedOpportunity, AttentionInbox, AttentionTab, AttentionCursorPayload, PaginatedAttentionView } from './opportunity-ranking-policy.js'
export { DefaultOpportunityRankingPolicy } from './opportunity-ranking-policy.js'

export type { OpportunityBookmark } from './opportunity-bookmark.js'
export { encodeBookmark, decodeBookmark } from './opportunity-bookmark.js'

// ── O2.8: Market Feed Service ────────────────────────────────────────
export type { FeedSourceRegistration, DeltaSyncResult } from './market-feed-service.js'
export { MarketFeedService } from './market-feed-service.js'

// ── Application Kit (Day 2: copy-paste projection for application forms) ──
export type { ApplicationKitModel } from './application-kit.js'
export { buildApplicationKit, applicationKitProjector } from './application-kit.js'

// ── Application (Day 3: what I did about an opportunity) ──────────────
export type {
  ApplicationPlatform,
  ApplicationStatus,
  ApplicationOutcome,
  ApplicationDocuments,
  Application,
  ApplicationRepository,
  NextActionItem,
  ApplicationSummary,
} from './application.js'
export { parseApplication, createApplication, markApplied, MemoryApplicationRepository, transitionApplication, summarizeApplications, APPLICATION_STATUSES, APPLICATION_PLATFORMS } from './application.js'

// ── Verdict Quality Benchmark Fixtures ─────────────────────────────
export type { GroundTruthOpportunity } from './fixtures/verdict-ground-truth.js'
export { VERDICT_GROUND_TRUTH_DATASET } from './fixtures/verdict-ground-truth.js'
export { VERDICT_GROUND_TRUTH_DATASET_V2 } from './fixtures/verdict-ground-truth-v2.js'
export { VERDICT_GROUND_TRUTH_DATASET_OOS } from './fixtures/verdict-ground-truth-oos.js'

export type { VerdictBenchmarkMetrics } from './verdict-benchmark.js'
export { runVerdictQualityBenchmark } from './verdict-benchmark.js'

// ── Scaled Attention Validation ────────────────────────────────────
export type { AttentionValidationMetrics } from './attention-validation.js'
export { runAttentionValidationAtScale } from './attention-validation.js'
export type { GeneralizationBenchmarkResult, BorderCaseFailure } from './attention-validation-v2.js'
export { runGeneralizationBenchmarkV2 } from './attention-validation-v2.js'
export type { OOSValidationBenchmarkResult, OOSFailure } from './attention-validation-oos.js'
export { runOutOfSampleValidationBenchmark } from './attention-validation-oos.js'
export type {
  PerItemResult,
  VerdictTransition,
  CausalContributionMetrics,
  CausalContributionBenchmarkResult,
} from './causal-contribution-benchmark.js'
export { runCausalContributionBenchmark } from './causal-contribution-benchmark.js'




export { deriveOpportunityStage, decideToApply } from './opportunity-stage.js'
export type { OpportunityStage, OpportunityState } from './opportunity-stage.js'
