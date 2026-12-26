import { z } from "zod";

/** Translator scoped to the "validation" message namespace. */
export type ValidationT = (key: string, values?: Record<string, string | number>) => string;

export const CURRENCIES = ["USD"] as const;

const optionalRate = (t: ValidationT) =>
  z
    .string()
    .trim()
    .regex(/^\d{0,6}$/, t("wholeNumbers"))
    .transform((value) => (value === "" ? null : Number(value)));

const SOCIAL_HOSTS = {
  instagram: "instagram.com",
  tiktok: "tiktok.com",
  facebook: "facebook.com",
  youtube: "youtube.com",
  linkedin: "linkedin.com",
} as const;

/** Canonical URL for a bare @handle on each network. */
const HANDLE_URLS: Record<keyof typeof SOCIAL_HOSTS, (handle: string) => string> = {
  instagram: (handle) => `https://www.instagram.com/${handle}`,
  tiktok: (handle) => `https://www.tiktok.com/@${handle}`,
  facebook: (handle) => `https://www.facebook.com/${handle}`,
  youtube: (handle) => `https://www.youtube.com/@${handle}`,
  linkedin: (handle) => `https://www.linkedin.com/in/${handle}`,
};

/** Accepts a full URL, a bare domain URL or an @handle and returns a canonical https URL. */
export function normalizeSocialUrl(network: keyof typeof SOCIAL_HOSTS, value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const host = SOCIAL_HOSTS[network];
  const handleMatch = trimmed.match(/^@?([A-Za-z0-9._-]{1,40})$/);
  if (handleMatch) return HANDLE_URLS[network](handleMatch[1]);
  try {
    const url = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    if (!url.hostname.replace(/^www\./, "").endsWith(host)) return undefined;
    url.protocol = "https:";
    return url.toString();
  } catch {
    return undefined;
  }
}

const socialField = (t: ValidationT, network: keyof typeof SOCIAL_HOSTS) =>
  z
    .string()
    .trim()
    .max(300)
    .transform((value, ctx) => {
      const normalized = normalizeSocialUrl(network, value);
      if (normalized === undefined) {
        ctx.addIssue({ code: "custom", message: t("socialHandle", { network }) });
        return z.NEVER;
      }
      return normalized;
    });

const websiteField = (t: ValidationT) =>
  z
    .string()
    .trim()
    .max(300)
    .transform((value, ctx) => {
      if (!value) return null;
      try {
        const url = new URL(value.startsWith("http") ? value : `https://${value}`);
        if (!url.hostname.includes(".")) throw new Error("invalid host");
        return url.toString();
      } catch {
        ctx.addIssue({ code: "custom", message: t("websiteUrl") });
        return z.NEVER;
      }
    });

const optionalPhone = (t: ValidationT) =>
  z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s()-]/g, ""))
    .refine((value) => value === "" || /^\+?[0-9]{7,15}$/.test(value), t("phoneFormat"))
    .transform((value) => (value === "" ? null : value));

const basicsShape = (t: ValidationT) => ({
  displayName: z.string().trim().min(2, t("enterName")).max(80),
  cityId: z
    .number({ error: t("chooseCity") })
    .int()
    .nonnegative(t("chooseCity")),
  customLocation: z.string().trim().max(120).optional().default(""),
  headline: z.string().trim().max(120).optional().default(""),
  bio: z.string().trim().min(40, t("bioTooShort")).max(1500, t("bioTooLong")),
});

export const PROFILE_KINDS = ["personal-trainer", "gym"] as const;
export type ProfileKind = (typeof PROFILE_KINDS)[number];

const servicesShape = (t: ValidationT) => ({
  kind: z.enum(PROFILE_KINDS, { error: t("chooseCategory") }),
  categoryId: z
    .number({ error: t("chooseCategory") })
    .int()
    .positive(t("chooseCategory")),
  modalityIds: z
    .array(z.string())
    .max(4, t("chooseUpTo", { max: 4 }))
    .transform((ids) => ids.map(Number).filter((id) => Number.isInteger(id) && id > 0)),
  specialtyIds: z
    .array(z.string())
    .max(8, t("chooseUpTo", { max: 8 }))
    .transform((ids) => ids.map(Number).filter((id) => Number.isInteger(id) && id > 0)),
  sessionTypeIds: z
    .array(z.string())
    .max(4, t("chooseUpTo", { max: 4 }))
    .transform((ids) => ids.map(Number).filter((id) => Number.isInteger(id) && id > 0))
    .optional()
    .default([]),
  amenityIds: z
    .array(z.string())
    .max(12, t("chooseUpTo", { max: 12 }))
    .transform((ids) => ids.map(Number).filter((id) => Number.isInteger(id) && id > 0))
    .optional()
    .default([]),
  equipmentIds: z
    .array(z.string())
    .max(20, t("chooseUpTo", { max: 20 }))
    .transform((ids) => ids.map(Number).filter((id) => Number.isInteger(id) && id > 0))
    .optional()
    .default([]),
  rateMin: optionalRate(t),
  rateMax: optionalRate(t),
  currency: z.enum(CURRENCIES),
  trialSession: z.boolean().optional().default(false),
  openingHours: z.string().trim().max(300).optional().default(""),
});

const linksShape = (t: ValidationT) => ({
  instagramUrl: socialField(t, "instagram"),
  tiktokUrl: socialField(t, "tiktok"),
  facebookUrl: socialField(t, "facebook"),
  youtubeUrl: socialField(t, "youtube"),
  linkedinUrl: socialField(t, "linkedin"),
  websiteUrl: websiteField(t),
  whatsapp: optionalPhone(t),
  phone: optionalPhone(t),
});

type RefineInput = {
  kind: ProfileKind;
  cityId: number;
  customLocation: string;
  modalityIds: number[];
  rateMin: number | null;
  rateMax: number | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  facebookUrl: string | null;
  youtubeUrl: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
  whatsapp: string | null;
  phone: string | null;
};

function refineProfile(t: ValidationT, data: RefineInput, ctx: z.RefinementCtx) {
  if (data.kind === "gym") {
    // Gyms need a listed city AND a street address — that's how people find them.
    if (data.cityId <= 0) {
      ctx.addIssue({ code: "custom", path: ["cityId"], message: t("chooseCity") });
    }
    if (data.customLocation.length < 2) {
      ctx.addIssue({ code: "custom", path: ["customLocation"], message: t("enterAddress") });
    }
  } else {
    if (data.cityId <= 0 && data.customLocation.length < 2) {
      ctx.addIssue({
        code: "custom",
        path: ["cityId"],
        message: t("chooseCityOrCustom"),
      });
    }
    if (data.modalityIds.length === 0) {
      ctx.addIssue({ code: "custom", path: ["modalityIds"], message: t("chooseModality") });
    }
  }
  if (data.rateMin !== null && data.rateMax !== null && data.rateMin > data.rateMax) {
    ctx.addIssue({ code: "custom", path: ["rateMax"], message: t("rateOrder") });
  }
  const hasContactChannel = [
    data.instagramUrl,
    data.tiktokUrl,
    data.facebookUrl,
    data.youtubeUrl,
    data.linkedinUrl,
    data.websiteUrl,
    data.whatsapp,
    data.phone,
  ].some(Boolean);
  if (!hasContactChannel) {
    ctx.addIssue({
      code: "custom",
      path: ["instagramUrl"],
      message: t("needOneLink"),
    });
  }
}

export function buildProfileSchema(t: ValidationT) {
  return z
    .object({ ...basicsShape(t), ...servicesShape(t), ...linksShape(t) })
    .superRefine((data, ctx) => refineProfile(t, data, ctx));
}

export function buildEmailSchema(t: ValidationT) {
  return z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email(t("validEmail")));
}

// ---------------------------------------------------------------------------
// Dashboard-only details (not part of the signup wizard)
// ---------------------------------------------------------------------------

const optionalIdList = (t: ValidationT, max: number) =>
  z
    .array(z.string())
    .max(max, t("chooseUpTo", { max }))
    .transform((ids) => ids.map(Number).filter((id) => Number.isInteger(id) && id > 0));

const educationEntrySchema = (t: ValidationT) =>
  z.object({
    degree: z.string().trim().min(2, t("degree")).max(120),
    institution: z.string().trim().max(120).optional().default(""),
    year: z
      .string()
      .trim()
      .regex(/^(\d{4})?$/, t("fourDigitYear"))
      .transform((value) => (value === "" ? null : Number(value)))
      .refine(
        (value) => value === null || (value >= 1950 && value <= new Date().getFullYear()),
        t("validYear"),
      ),
  });

export function buildDetailsSchema(t: ValidationT) {
  return z.object({
    sessionTypeIds: optionalIdList(t, 4),
    amenityIds: optionalIdList(t, 12),
    equipmentIds: optionalIdList(t, 20),
    languages: z
      .array(z.string().trim().min(1).max(40, t("languageTooLong")))
      .max(10, t("tooManyLanguages"))
      .transform((values) => {
        const seen = new Set<string>();
        return values
          .map((value) => value.replace(/\s+/g, " "))
          .filter((value) => {
            const key = value.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
      }),
    education: z.array(educationEntrySchema(t)).max(12, t("tooManyEducation")),
  });
}

export type DetailsFormInput = z.input<ReturnType<typeof buildDetailsSchema>>;
export type DetailsFormValues = z.output<ReturnType<typeof buildDetailsSchema>>;
export type EducationEntry = z.output<ReturnType<typeof educationEntrySchema>>;

export const emptyDetailsInput: DetailsFormInput = {
  sessionTypeIds: [],
  amenityIds: [],
  equipmentIds: [],
  languages: [],
  education: [],
};

export type ProfileFormInput = z.input<ReturnType<typeof buildProfileSchema>>;
export type ProfileFormValues = z.output<ReturnType<typeof buildProfileSchema>>;

// Step 0 (the kind chooser) lives in the wizard itself — these are the steps
// that follow, which differ between trainers and gyms.
const LINKS_STEP = {
  titleKey: "step3",
  fields: [
    "instagramUrl",
    "tiktokUrl",
    "facebookUrl",
    "youtubeUrl",
    "linkedinUrl",
    "websiteUrl",
    "whatsapp",
    "phone",
  ],
} as const;

export const SIGNUP_STEPS: Record<
  ProfileKind,
  readonly { titleKey: string; fields: readonly (keyof ProfileFormInput)[] }[]
> = {
  "personal-trainer": [
    {
      titleKey: "step1",
      fields: ["displayName", "cityId", "customLocation", "headline", "bio"],
    },
    {
      titleKey: "step2",
      fields: ["modalityIds", "specialtyIds", "rateMin", "rateMax", "trialSession"],
    },
    LINKS_STEP,
  ],
  gym: [
    {
      titleKey: "step1",
      fields: ["displayName", "cityId", "customLocation", "headline", "bio"],
    },
    {
      titleKey: "step2",
      fields: [
        "specialtyIds",
        "sessionTypeIds",
        "amenityIds",
        "equipmentIds",
        "rateMin",
        "rateMax",
        "openingHours",
      ],
    },
    LINKS_STEP,
  ],
};

export const emptyProfileInput: ProfileFormInput = {
  kind: "personal-trainer",
  categoryId: 0,
  displayName: "",
  cityId: 0,
  customLocation: "",
  headline: "",
  bio: "",
  modalityIds: [],
  specialtyIds: [],
  sessionTypeIds: [],
  amenityIds: [],
  equipmentIds: [],
  rateMin: "",
  rateMax: "",
  currency: "USD",
  trialSession: false,
  openingHours: "",
  instagramUrl: "",
  tiktokUrl: "",
  facebookUrl: "",
  youtubeUrl: "",
  linkedinUrl: "",
  websiteUrl: "",
  whatsapp: "",
  phone: "",
};

// ---------------------------------------------------------------------------
// Admin invite drafts — every field optional
// ---------------------------------------------------------------------------
//
// The admin gifts trainers a pre-filled profile. Any field may be left blank;
// whatever is missing is collected on the claim screen (name + location are
// the only hard requirements to materialize a profile).

export function buildInviteSchema(t: ValidationT) {
  return z
    .object({
      displayName: z.string().trim().max(80).optional().default(""),
      cityId: z.number().int().nonnegative().optional().default(0),
      customLocation: z.string().trim().max(120).optional().default(""),
      headline: z.string().trim().max(120).optional().default(""),
      bio: z.string().trim().max(1500).optional().default(""),
      categoryId: z.number().int().positive().optional(),
      modalityIds: optionalIdList(t, 4).optional().default([]),
      specialtyIds: optionalIdList(t, 5).optional().default([]),
      sessionTypeIds: optionalIdList(t, 4).optional().default([]),
      amenityIds: optionalIdList(t, 12).optional().default([]),
      equipmentIds: optionalIdList(t, 20).optional().default([]),
      rateMin: optionalRate(t),
      rateMax: optionalRate(t),
      currency: z.enum(CURRENCIES).optional().default("USD"),
      trialSession: z.boolean().optional().default(false),
      openingHours: z.string().trim().max(300).optional().default(""),
      ...linksShape(t),
      languages: z
        .array(z.string().trim().min(1).max(40, t("languageTooLong")))
        .max(10, t("tooManyLanguages"))
        .optional()
        .default([]),
      education: z
        .array(educationEntrySchema(t))
        .max(12, t("tooManyEducation"))
        .optional()
        .default([]),
    })
    .superRefine((data, ctx) => {
      if (data.rateMin !== null && data.rateMax !== null && data.rateMin > data.rateMax) {
        ctx.addIssue({ code: "custom", path: ["rateMax"], message: t("rateOrder") });
      }
    });
}

export type InviteFormInput = z.input<ReturnType<typeof buildInviteSchema>>;
export type InviteFormValues = z.output<ReturnType<typeof buildInviteSchema>>;

export const emptyInviteInput: InviteFormInput = {
  displayName: "",
  cityId: 0,
  customLocation: "",
  headline: "",
  bio: "",
  categoryId: undefined,
  modalityIds: [],
  specialtyIds: [],
  sessionTypeIds: [],
  amenityIds: [],
  equipmentIds: [],
  rateMin: "",
  rateMax: "",
  currency: "USD",
  trialSession: false,
  openingHours: "",
  instagramUrl: "",
  tiktokUrl: "",
  facebookUrl: "",
  youtubeUrl: "",
  linkedinUrl: "",
  websiteUrl: "",
  whatsapp: "",
  phone: "",
  languages: [],
  education: [],
};

// ---------------------------------------------------------------------------
// Claim screen — only the fields a draft can't be materialized without
// ---------------------------------------------------------------------------

export function buildClaimSchema(t: ValidationT) {
  return z
    .object({
      displayName: z.string().trim().min(2, t("enterName")).max(80),
      cityId: z.number().int().nonnegative().default(0),
      customLocation: z.string().trim().max(120).optional().default(""),
    })
    .superRefine((data, ctx) => {
      if (data.cityId <= 0 && data.customLocation.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["cityId"],
          message: t("chooseCityOrCustom"),
        });
      }
    });
}

export type ClaimFormInput = z.input<ReturnType<typeof buildClaimSchema>>;
export type ClaimFormValues = z.output<ReturnType<typeof buildClaimSchema>>;
