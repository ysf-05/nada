/**
 * Every model parameter lives here as low / mid / high.
 * Each one cites its source or is marked ASSUMPTION or CONFIG.
 * The UI draws uncertainty bands from the low and high values.
 */

export interface Range { low: number; mid: number; high: number }

export const SOURCES = {
  hoogendoorn2023: {
    label: 'Hoogendoorn et al., CaCl₂-loaded polyacrylamide hydrogels, arXiv:2311.03218 (2023)',
    url: 'https://arxiv.org/abs/2311.03218',
  },
  filmsPMC9120194: {
    label: 'Scalable super hygroscopic polymer films, PMC9120194',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9120194/',
  },
  reviewPMC13521032: {
    label: 'Atmospheric Water Harvesting Through Polymer Hydrogel Sorbents (review), PMC13521032',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13521032/',
  },
} as const

/**
 * Isotherm u_eq(RH) = a·RH / (1 − b·RH), RH as a fraction 0–1, u in g water per g dry gel.
 * Mid: two-point fit to 0.92 g/g at 30% RH and 2.38 g/g at 70% RH
 * (SOURCE: hoogendoorn2023). Reproduces both anchors; ≈3.2 g/g at 90% RH.
 */
export const ISOTHERM = {
  a: 2.86,
  b: 0.228,
  /** Anchors of the fit. Outside this RH span the curve is extrapolated (UNVALIDATED). */
  validatedRh: [0.3, 0.7] as const,
  anchors: [
    { rh: 0.3, u: 0.92 },
    { rh: 0.7, u: 2.38 },
  ],
  /**
   * Scale on u_eq. Low 0.7× and high 1.2× mid.
   * ASSUMPTION: covers other gel recipes and home-made gels rather than lab gels.
   */
  scale: { low: 0.7, mid: 1, high: 1.2 } satisfies Range,
}

/**
 * Time constant τ (hours) of first-order approach to equilibrium.
 * ASSUMPTION. Basis: thin salt–polymer films run 14–24 sorption cycles a day
 * (SOURCE: filmsPMC9120194), so thin layers respond within about an hour; a
 * tray gel several mm thick is slower. First parameter to calibrate from tray data.
 */
export const TAU_HOURS: Range = { low: 1, mid: 3, high: 6 }

/** CONFIG: user-editable on the Tray screen. */
export const TRAY_DEFAULTS = {
  dryGelGrams: 100,
  areaM2: 0.04, // 20 × 20 cm
}

/**
 * Flag (never clip) forecasts above this overnight uptake per area.
 * SOURCE: lignosulfonate/chitosan/CaCl₂ hydrogel absorbed ≈1.34 kg m⁻² overnight (reviewPMC13521032).
 */
export const PLAUSIBILITY_KG_PER_M2_NIGHT = 1.34

/** Daytime release fraction r. ASSUMPTION. */
export const RELEASE_FRACTION: Range = { low: 0.5, mid: 0.7, high: 0.9 }

/** Collection efficiency c: share of released vapour condensed into the cup. ASSUMPTION. */
export const COLLECTION_EFFICIENCY: Range = { low: 0.3, mid: 0.5, high: 0.7 }

/**
 * Hours of usable sun after closing before the cup is worth collecting.
 * ASSUMPTION: no source yet; to be replaced by measured cup mass.
 * An hour counts as sunny when solar elevation > 15° and cloud cover < 70%.
 */
export const RELEASE_SUN_HOURS = 4

/**
 * Verdict thresholds on mid-case overnight uptake (g water per g dry gel).
 * ASSUMPTION: app thresholds chosen to split Al Dhafra winter nights, not a physical constant.
 */
export const VERDICT_G_PER_G = { good: 1.5, fair: 0.8 }

/** Reason words thresholds. ASSUMPTION (descriptive only, not used in the uptake model). */
export const REASON_THRESHOLDS = { humidRh: 60, dryRh: 40, windyKmh: 25, cloudyPct: 60 }

/** Cross-check shown on the Method page. SOURCE: filmsPMC9120194. */
export const CROSS_CHECK = { label: 'Salt–biomass films', uRange: [0.64, 0.96], rhRange: [15, 30] }

/**
 * Default drinking-water need: 2 litres per adult per day.
 * SOURCE: WHO Guidelines for drinking-water quality, 4th ed. incorporating the
 * 1st and 2nd addenda (2022), ch. 8: default adult consumption of 2 L/day.
 */
export const DRINKING_L_PER_PERSON_DAY = 2
export const WHO_GDWQ = {
  label: 'WHO Guidelines for drinking-water quality, 4th ed. (2022), chapter 8',
  url: 'https://www.ncbi.nlm.nih.gov/books/n/who352532/ch8/',
}
