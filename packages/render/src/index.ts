export {
  formActionDefs,
  inputComponentDefs,
  nikkaCatalog,
  nikkaOutputCatalog,
  outputActionDefs,
  outputComponentDefs,
  type NikkaCatalog,
  type NikkaOutputCatalog,
} from "./catalog"

export {
  compileInputSchemaToSpec,
  extractDefaultValues,
  mergeInputValues,
  type CompileInputSpecOptions,
} from "./compile-input-spec"

export {
  buildFallbackOutputSpec,
  buildOutputSystemPrompt,
  validateOutputSpec,
  type SpecValidationSummary,
} from "./prompt"

export { nikkaRegistry } from "./registry"

export {
  RoutineFormRenderer,
  type RoutineFormRendererProps,
} from "./components/routine-form-renderer"

export {
  RoutineOutputRenderer,
  type RoutineOutputRendererProps,
} from "./components/routine-output-renderer"

export {
  MODULE_INPUT_FIELD_TYPES,
  moduleInputFieldSchema,
  moduleInputOptionSchema,
  moduleInputSchemaValidator,
  moduleInputVisibilitySchema,
  moduleOutputActionConfirmSchema,
  moduleOutputActionDefSchema,
  moduleOutputSchemaValidator,
  parseModuleInputSchema,
  parseModuleOutputSchema,
  type ModuleInputField,
  type ModuleInputFieldType,
  type ModuleInputOption,
  type ModuleInputSchema,
  type ModuleInputVisibility,
  type ModuleOutputActionConfirm,
  type ModuleOutputActionDef,
  type ModuleOutputSchema,
  type RoutineFormValues,
  type RoutineOutputActionEvent,
  type RoutineRunActionRecord,
  type RoutineRunEvent,
} from "./types"

export type { Spec } from "@json-render/core"
