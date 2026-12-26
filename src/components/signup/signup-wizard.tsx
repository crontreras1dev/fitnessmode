"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMessages, useTranslations } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { useForm, type FieldErrors } from "react-hook-form";
import { termName } from "@/i18n/terms";
import type { Taxonomy } from "@/lib/db/queries";
import {
  buildEmailSchema,
  buildProfileSchema,
  emptyProfileInput,
  SIGNUP_STEPS,
  type ProfileFormInput,
  type ProfileFormValues,
  type ProfileKind,
} from "@/lib/validation/profile";
import { submitSignup, type SignupResult } from "@/app/[locale]/(auth)/signup/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { LegalConsent } from "@/components/legal/legal-consent";
import { termIcon } from "@/components/ui/term-icon";
import { BasicsFields, GymServicesFields, LinksFields, ServicesFields } from "./profile-fields";
import { StepIndicator } from "./step-indicator";

export function SignupWizard({
  taxonomy,
  requireEmail,
}: {
  taxonomy: Taxonomy;
  requireEmail: boolean;
}) {
  const t = useTranslations("signup");
  const tc = useTranslations("common");
  const ta = useTranslations("auth");
  const tv = useTranslations("validation");
  const messages = useMessages();
  const schema = useMemo(() => buildProfileSchema(tv), [tv]);
  const emailCheck = useMemo(() => buildEmailSchema(tv), [tv]);
  const [kind, setKind] = useState<ProfileKind | null>(null);
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string>();
  const [result, setResult] = useState<SignupResult | null>(null);
  const [pending, startTransition] = useTransition();
  const form = useForm<ProfileFormInput, unknown, ProfileFormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyProfileInput,
    mode: "onTouched",
  });
  const steps = kind ? SIGNUP_STEPS[kind] : [];
  const isLast = kind !== null && step === steps.length - 1;
  const stepTitles = steps.map((item) => t(item.titleKey));

  function chooseKind(next: ProfileKind) {
    const category = taxonomy.categories.find((item) => item.slug === next);
    setKind(next);
    form.setValue("kind", next);
    form.setValue("categoryId", category?.id ?? 0);
    form.clearErrors();
  }

  async function next() {
    const valid = await form.trigger([...steps[step].fields], { shouldFocus: true });
    if (valid) {
      setStep((current) => current + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function onInvalid(errors: FieldErrors<ProfileFormInput>) {
    const index = steps.findIndex((item) => item.fields.some((field) => field in errors));
    if (index >= 0) setStep(index);
  }

  const onSubmit = form.handleSubmit(() => {
    if (requireEmail) {
      const parsed = emailCheck.safeParse(email);
      if (!parsed.success) {
        setEmailError(parsed.error.issues[0]?.message);
        return;
      }
      setEmailError(undefined);
    }
    startTransition(async () => {
      setResult(
        await submitSignup({ profile: form.getValues(), email: requireEmail ? email : undefined }),
      );
    });
  }, onInvalid);

  if (result?.ok) {
    return (
      <Card role="status" className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold">{t("checkInbox")}</h2>
        <p className="text-text-muted">
          {t.rich("sentConfirmation", {
            email: result.email,
            strong: (chunks) => <strong className="text-text">{chunks}</strong>,
          })}
        </p>
      </Card>
    );
  }

  if (kind === null) {
    return (
      <Card>
        <fieldset className="flex flex-col gap-4">
          <legend className="text-lg font-semibold">{t("chooseKind")}</legend>
          <p className="text-text-muted text-sm">{t("chooseKindHint")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {taxonomy.categories.map((category) => {
              const Icon = termIcon("categories", category.slug);
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => chooseKind(category.slug as ProfileKind)}
                  className="border-border hover:border-brand hover:bg-surface flex flex-col items-start gap-2 rounded-2xl border p-5 text-left transition-colors"
                >
                  <Icon className="text-brand size-6" aria-hidden />
                  <span className="font-medium">{termName(messages, "categories", category)}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      </Card>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <StepIndicator steps={stepTitles} current={step} />
      <Card>
        <div hidden={step !== 0}>
          <BasicsFields form={form} kind={kind} />
        </div>
        <div hidden={step !== 1}>
          {kind === "gym" ? (
            <GymServicesFields form={form} taxonomy={taxonomy} />
          ) : (
            <ServicesFields form={form} taxonomy={taxonomy} />
          )}
        </div>
        <div hidden={step !== 2} className="flex flex-col gap-5">
          <LinksFields form={form} />
          {requireEmail ? (
            <Field label={ta("email")} htmlFor="email" error={emailError} hint={t("emailHint")}>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                aria-invalid={emailError ? true : undefined}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
          ) : null}
        </div>
      </Card>
      {result && !result.ok ? (
        <p role="alert" className="text-danger text-sm">
          {result.error}
        </p>
      ) : null}
      {isLast ? <LegalConsent className="text-center" /> : null}
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="secondary"
          onClick={() => {
            if (step === 0) {
              setKind(null);
            } else {
              setStep((current) => current - 1);
            }
          }}
        >
          {tc("back")}
        </Button>
        {isLast ? (
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? t("submitting") : requireEmail ? t("createProfile") : t("submitReview")}
          </Button>
        ) : (
          <Button size="lg" onClick={next}>
            {tc("continue")}
          </Button>
        )}
      </div>
    </form>
  );
}
