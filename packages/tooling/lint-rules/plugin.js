import { definePlugin } from "vite-plus/lint/plugins";
import cognitiveComplexity from "./rules/cognitive-complexity.js";
import noCamelcaseEventBinding from "./rules/no-camelcase-event-binding.js";
import noCardResizeObserver from "./rules/no-card-resize-observer.js";
import noCardTypeSniffing from "./rules/no-card-type-sniffing.js";
import noEntityUndefinedCheck from "./rules/no-entity-undefined-check.js";
import noIdentityArithmetic from "./rules/no-identity-arithmetic.js";
import noIndexFallback from "./rules/no-index-fallback.js";
import noMutation from "./rules/no-mutation.js";
import noMwcElements from "./rules/no-mwc-elements.js";
import haLocalizeKeys from "./rules/ha-localize-keys.js";
import hacsLinkCategory from "./rules/hacs-link-category.js";
import noSlicedSvg from "./rules/no-sliced-svg.js";
import noNativeDateInput from "./rules/no-native-date-input.js";
import noPacedKeyPoints from "./rules/no-paced-key-points.js";
import noReactiveMutation from "./rules/no-reactive-mutation.js";
import noUnsupportedCss from "./rules/no-unsupported-css.js";
import noUnsupportedRuntimeApis from "./rules/no-unsupported-runtime-apis.js";
import documentedOptions from "./rules/documented-options.js";
import domainNames from "./rules/domain-names.js";
import noAssertionBypass from "./rules/no-assertion-bypass.js";
import noSwallowedError from "./rules/no-swallowed-error.js";
import noTautologicalTest from "./rules/no-tautological-test.js";
import testBesideModule from "./rules/test-beside-module.js";

export default definePlugin({
  meta: { name: "flixlix" },
  rules: {
    "cognitive-complexity": cognitiveComplexity,
    "no-camelcase-event-binding": noCamelcaseEventBinding,
    "no-card-resize-observer": noCardResizeObserver,
    "no-card-type-sniffing": noCardTypeSniffing,
    "no-entity-undefined-check": noEntityUndefinedCheck,
    "no-identity-arithmetic": noIdentityArithmetic,
    "no-index-fallback": noIndexFallback,
    "no-mutation": noMutation,
    "no-mwc-elements": noMwcElements,
    "no-sliced-svg": noSlicedSvg,
    "ha-localize-keys": haLocalizeKeys,
    "hacs-link-category": hacsLinkCategory,
    "no-native-date-input": noNativeDateInput,
    "no-paced-key-points": noPacedKeyPoints,
    "no-reactive-mutation": noReactiveMutation,
    "no-unsupported-css": noUnsupportedCss,
    "no-unsupported-runtime-apis": noUnsupportedRuntimeApis,
    "documented-options": documentedOptions,
    "domain-names": domainNames,
    "no-assertion-bypass": noAssertionBypass,
    "no-swallowed-error": noSwallowedError,
    "no-tautological-test": noTautologicalTest,
    "test-beside-module": testBesideModule,
  },
});
