"use strict";
// Strong action verbs that start impact-focused resume bullets.
const VERBS = new Set(`accelerated achieved administered analyzed analysed architected automated built championed collaborated
configured conducted consolidated containerized coordinated created cut debugged decreased delivered deployed designed developed
devised directed drove eliminated enabled engineered enhanced established evaluated executed expanded facilitated generated guided
identified implemented improved increased initiated integrated introduced investigated launched led leveraged maintained managed
mentored migrated modeled modelled monitored negotiated optimized optimised orchestrated organized organised oversaw owned
partnered pioneered planned prepared presented prioritized produced programmed published raised rebuilt redesigned reduced
refactored released researched resolved restructured reviewed revamped scaled secured shipped simplified solved spearheaded
standardized streamlined strengthened supported tested trained transformed troubleshot upgraded validated wrote won
authored boosted compiled contributed crafted customized diagnosed documented earned extended formulated gathered headed
installed instituted mapped measured merged overhauled performed proposed prototyped realized recommended reengineered
reported rolled saved secured selected spearheaded taught tracked translated unified updated visualized
applied assembled audited bootstrapped benchmarked cleaned curated demonstrated detected distributed fine-tuned fixed
trained deployed hosted incorporated inspected iterated logged operated ported processed ran sourced structured submitted
synthesized tuned turned utilized volunteered coached founded organised participated secured sold`.split(/\s+/));

const FILLER = /\b(responsible for|duties included|worked on|helped with|assisted with|involved in|tasked with|in charge of|hard[- ]working|team player|go[- ]getter)\b/gi;

module.exports = { VERBS, FILLER };
