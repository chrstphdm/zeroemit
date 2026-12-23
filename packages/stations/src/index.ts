/** Treatment stations (ADR 0011). No Node or DOM API: the simulator imports this module. */
export * from "./table.js";
export { hasResidue, InvalidReading, isStationId, parseReading, readingJson, treat, type Reading, type Treatment } from "./treat.js";
export { EXIT_INVALID, EXIT_USAGE, FAULTY_STATION_ENV, runStation, USAGE, type StationIo } from "./command.js";
export { STATIONS_IMAGE, STATIONS_IMAGE_VERSION } from "./image.js";

export { executeStationTask, type VirtualStationRequest, type VirtualStationResponse } from "./virtual-task.js";

export { runAgent, MAX_BOOMS, BOOM_CAPTURE_PERCENT, CULTURE_REMOVAL_PERCENT } from "./agents.js";

export { assessTreatmentBudget, BOOM_PREPARATION_COST, BOOM_APPLICATION_COST, type TreatmentBudgetSpec, type BudgetTask, type BudgetFile, type BudgetResult } from "./treatment-budget.js";

export { FIELD_PLASTICS_LIMIT } from "./field.js";
