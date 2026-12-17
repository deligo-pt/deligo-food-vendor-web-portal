/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import SignatureCanvas from "react-signature-canvas";
// import { signAgreementReq } from "@/services/agreement.service";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { ArrowLeftCircle, Ban, CalendarClock, CheckCircle2, Repeat } from "lucide-react";

import { useTranslation } from "@/src/hooks/use-translation";
import { uploadImagesReq } from "@/src/services/upload/upload.service";
import { signAgreement } from "@/src/services/becomeVendor/become-vendor";
import { AGREEMENT_SIGNED_EVENT } from "@/src/consts/agreement.const";
import { FileUploadZone } from "./FileUploadZone";
import { IAgreement } from "@/src/types/agreement.type";
import { TPosPaymentChoice, TSignAgreementPayload } from "@/src/types/vendor-rank.type";
import { agreementErrorText } from "@/src/utils/agreementErrors";
import { errorKeyOf } from "@/src/utils/apiError";

interface AgreementViewerProps {
    agreement: IAgreement;
    /**
     * A vendor or branch that has not decided on a POS device yet
     * (`hasPosPaymentDecision: false`). Branches get the choice since the
     * backend change of 17 Dec 2026 (the guide of 15 Dec still says never).
     * Never on a re-sign: the flag is true once decided.
     */
    askPosChoice: boolean;
}

type SignatureMethod = "DRAWN" | "UPLOADED";
/** The three answers a first-time vendor or branch must pick from. */
type PosChoice = TPosPaymentChoice | "NO";

const POS_CHOICES: { value: PosChoice; titleKey: string; bodyKey: string; icon: typeof Repeat }[] = [
    { value: "MONTHLY_RENTAL", titleKey: "pos_opt_monthly_rental", bodyKey: "pos_opt_monthly_rental_desc", icon: Repeat },
    { value: "TEN_INSTALLMENTS", titleKey: "pos_opt_ten_installments", bodyKey: "pos_opt_ten_installments_desc", icon: CalendarClock },
    { value: "NO", titleKey: "pos_opt_no", bodyKey: "pos_opt_no_desc", icon: Ban },
];

export default function AgreementViewer({ agreement, askPosChoice }: AgreementViewerProps) {
    const { t } = useTranslation();
    const router = useRouter();
    const [, startTransition] = useTransition();

    const partySigRef = useRef<SignatureCanvas | null>(null);
    const signatureFileRef = useRef<HTMLInputElement | null>(null);
    const stampFileRef = useRef<HTMLInputElement | null>(null);

    const [isPartyEmpty, setIsPartyEmpty] = useState(true);
    const [partySignatureMethod, setPartySignatureMethod] =
        useState<SignatureMethod>("DRAWN");
    const [uploadedSignatureUrl, setUploadedSignatureUrl] = useState<string | null>(
        null
    );
    const [partyStamp, setPartyStamp] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [isUploadingStamp, setIsUploadingStamp] = useState(false);

    // Required on the first signing (YES + plan, or NO); nothing is preselected,
    // so the vendor makes the choice on purpose.
    const [posChoice, setPosChoice] = useState<PosChoice | null>(null);

    const [signedPdfUrl, setSignedPdfUrl] = useState<string | null>(
        agreement?.signedPdfPath || null
    );
    const [isSubmitting, setIsSubmitting] = useState(false);

    const pdfUrl = signedPdfUrl || agreement?.signedPdfPath || agreement?.draftPdfPath || "";

    const handleClearParty = () => {
        partySigRef.current?.clear();
        setIsPartyEmpty(true);
    };

    const handlePartyEnd = () => {
        setIsPartyEmpty(!!partySigRef.current?.isEmpty());
    };

    const handleSignatureMethodChange = (method: SignatureMethod) => {
        setPartySignatureMethod(method);
        setUploadedSignatureUrl(null);
        setIsPartyEmpty(true);
        if (partySigRef.current) {
            partySigRef.current.clear();
        }
        if (signatureFileRef.current) {
            signatureFileRef.current.value = "";
        }
    };

    const handleFileUpload = async (
        e: React.ChangeEvent<HTMLInputElement>,
        type: "signature" | "stamp"
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            toast.error("Please upload an image file (PNG, JPG, etc.)");
            return;
        }

        const toastId = toast.loading(
            type === "signature" ? "Uploading signature..." : "Uploading stamp..."
        );

        if (type === "signature") setIsUploading(true);
        else setIsUploadingStamp(true);

        try {
            const uploadResult = await uploadImagesReq([file]);

            if (uploadResult.success && uploadResult.data?.[0]) {
                if (type === "signature") {
                    setUploadedSignatureUrl(uploadResult.data[0]);
                    setIsPartyEmpty(false);
                } else {
                    setPartyStamp(uploadResult.data[0]);
                }
                toast.success(
                    type === "signature"
                        ? "Signature uploaded successfully!"
                        : "Stamp uploaded successfully!",
                    { id: toastId }
                );
            } else {
                toast.error(uploadResult.message || "Upload failed", { id: toastId });
            }
        } catch (error: any) {
            console.error("Upload error:", error);
            toast.error(error?.message || "Failed to upload", { id: toastId });
        } finally {
            if (type === "signature") setIsUploading(false);
            else setIsUploadingStamp(false);
        }
    };

    const clearStamp = () => {
        setPartyStamp(null);
        if (stampFileRef.current) {
            stampFileRef.current.value = "";
        }
    };

    const handleSubmit = async () => {
        const toastId = toast.loading(t("agr_submitting_signature"));
        setIsSubmitting(true);

        if (partySignatureMethod === "DRAWN") {
            if (!partySigRef.current || partySigRef.current.isEmpty()) {
                toast.error(t("agr_draw_signature_first"), {
                    id: toastId,
                });
                setIsSubmitting(false);
                return;
            }
        } else {
            if (!uploadedSignatureUrl) {
                toast.error(t("agr_upload_signature_first"), {
                    id: toastId,
                });
                setIsSubmitting(false);
                return;
            }
        }

        let partySignature: string;

        if (partySignatureMethod === "DRAWN") {
            partySignature = partySigRef.current!
                .getTrimmedCanvas()
                .toDataURL("image/png");
        } else {
            partySignature = uploadedSignatureUrl!;
        }

        const payload: TSignAgreementPayload = {
            partySignatureMethod,
            partySignature,
            // POS fields only on the first signing (vendor or branch).
            ...(askPosChoice && posChoice === "NO" && { posPaymentDecision: "NO" as const }),
            ...(askPosChoice && posChoice && posChoice !== "NO" && {
                posPaymentDecision: "YES" as const,
                posPaymentOption: posChoice,
            }),
        };

        // Only include stamp if uploaded (optional)
        if (partyStamp) {
            payload.partyStamp = partyStamp;
        }

        try {
            const res = await signAgreement(agreement?._id, payload);

            if (res?.success) {
                toast.success(t("agr_signed_toast"), { id: toastId });
                setSignedPdfUrl(res?.data?.signedPdfPath);
                // The topbar's re-sign notice checks again (it isn't reloaded).
                window.dispatchEvent(new Event(AGREEMENT_SIGNED_EVENT));
                // The page reloads the agreement (now SIGNED) and the profile
                // (onboardingStep COMPLETED), which lifts the agreement gate.
                startTransition(() => {
                    router.refresh();
                });
                return;
            }

            toast.error(agreementErrorText(res, t, t("agr_sign_failed")), { id: toastId });
            // A newer agreement replaced this one: show that one instead.
            if (errorKeyOf(res) === "AGREEMENT_SUPERSEDED") {
                startTransition(() => {
                    router.refresh();
                });
            }

        } catch (error: any) {
            console.error("Sign Agreement Error:", error);
            toast.error(error?.message || t("agr_sign_failed"), { id: toastId });
        } finally {
            setIsSubmitting(false);
        }
    };

    // Vendors now sign after approval (guide §3.5), so a signed agreement
    // only leads into the dashboard; submitting for approval happens earlier,
    // on the documents step.
    const handleContinue = () => {
        router.replace("/vendor/dashboard");
        router.refresh();
    };

    const handleSignClick = () => {
        if (askPosChoice && !posChoice) {
            toast.error(t("agr_err_pos_option_required"));
            return;
        }
        handleSubmit();
    };

    const isSubmitDisabled =
        (partySignatureMethod === "DRAWN" ? isPartyEmpty : !uploadedSignatureUrl) ||
        (askPosChoice && !posChoice) ||
        isSubmitting ||
        isUploading ||
        isUploadingStamp;

    return (
        <div className="w-full max-w-4xl mx-auto p-4">
            <div className="relative pb-2">
                <Button
                    onClick={() => router.back()}
                    variant="link"
                    className="inline-flex items-center px-4 text-sm gap-2 text-[#DC3173] p-0 h-4 cursor-pointer"
                >
                    <ArrowLeftCircle className="w-4 h-4" /> {t("goBack")}
                </Button>
            </div>
            <div className="space-y-4">
                <Card className="overflow-hidden border-none shadow-inner bg-slate-200 min-h-175 flex flex-col">
                    {/* PDF Viewer */}
                    <div className="grow relative">
                        <iframe
                            src={`${pdfUrl}`}
                            className="w-full h-full min-h-175 border-none"
                            title={t("agreement_pdf")}
                        />
                    </div>

                    {agreement?.signedPdfPath ? (
                        <div className="bg-slate-100 flex flex-col items-center gap-4 p-4">
                            <Button
                                onClick={handleContinue}
                                disabled={isSubmitDisabled}
                                className="bg-[#DC3173] hover:bg-[#c22b65] text-white px-12 py-7 text-md font-bold rounded-lg shadow-lg flex items-center gap-2 transition-transform active:scale-95"
                            >
                                <CheckCircle2 className="w-5 h-5" />
                                {t("completed_continue")}
                            </Button>
                        </div>
                    ) : (
                        <div className="bg-white p-6 border-t border-slate-200 space-y-6">

                            {/* POS device: once, on the first signing */}
                            {askPosChoice && (
                                <div className="space-y-3">
                                    <div>
                                        <Label className="text-sm font-bold text-slate-700">
                                            {t("pos_choice_title")} <span className="text-[#DC3173]">*</span>
                                        </Label>
                                        <p className="mt-1 text-xs text-slate-500">{t("pos_choice_hint")}</p>
                                    </div>
                                    <div role="radiogroup" aria-label={t("pos_choice_title")} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        {POS_CHOICES.map(({ value, titleKey, bodyKey, icon: Icon }) => {
                                            const selected = posChoice === value;
                                            return (
                                                <button
                                                    key={value}
                                                    type="button"
                                                    role="radio"
                                                    aria-checked={selected}
                                                    onClick={() => setPosChoice(value)}
                                                    className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC3173]/60 ${selected
                                                        ? "border-[#DC3173] bg-[#DC3173]/5 shadow-sm"
                                                        : "border-slate-200 bg-white hover:border-[#DC3173]/40"
                                                        }`}
                                                >
                                                    <div className="flex w-full items-center justify-between">
                                                        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${selected ? "bg-[#DC3173] text-white" : "bg-[#DC3173]/10 text-[#DC3173]"}`}>
                                                            <Icon className="h-4 w-4" />
                                                        </span>
                                                        <span className={`h-4 w-4 rounded-full border-2 ${selected ? "border-[#DC3173] bg-[#DC3173] ring-2 ring-inset ring-white" : "border-slate-300"}`} />
                                                    </div>
                                                    <span className="text-sm font-semibold text-slate-800">{t(titleKey)}</span>
                                                    <span className="text-xs leading-relaxed text-slate-500">{t(bodyKey)}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Signature Method */}
                            <div className="space-y-2">
                                <Label className="text-sm font-bold text-slate-700">
                                    {t("signature_method")} <span className="text-[#DC3173]">*</span>
                                </Label>
                                <Select
                                    value={partySignatureMethod}
                                    onValueChange={(value) =>
                                        handleSignatureMethodChange(value as SignatureMethod)
                                    }
                                >
                                    <SelectTrigger className="w-full md:w-64">
                                        <SelectValue placeholder={t("select_method")} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="DRAWN">{t("draw_signature")}</SelectItem>
                                        <SelectItem value="UPLOADED">{t("upload_signature")}</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Signature Area */}
                            <div className="space-y-2">
                                <Label className="text-sm font-bold text-slate-700">
                                    {t("party_signature")} <span className="text-[#DC3173]">*</span>
                                </Label>

                                {partySignatureMethod === "DRAWN" ? (
                                    <>
                                        <div className="border rounded-md bg-gray-50 relative">
                                            <SignatureCanvas
                                                ref={partySigRef}
                                                penColor="black"
                                                canvasProps={{
                                                    className: "w-full h-32",
                                                }}
                                                onEnd={handlePartyEnd}
                                            />
                                        </div>
                                        <div className="flex justify-end">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={handleClearParty}
                                                className="text-xs text-gray-500 hover:text-red-500"
                                            >
                                                {t("clear_signature")}
                                            </Button>
                                        </div>
                                    </>
                                ) : (
                                    <FileUploadZone
                                        inputRef={signatureFileRef}
                                        onChange={(e) => handleFileUpload(e, "signature")}
                                        isLoading={isUploading}
                                        previewUrl={uploadedSignatureUrl}
                                        onClear={() => {
                                            setUploadedSignatureUrl(null);
                                            setIsPartyEmpty(true);
                                            if (signatureFileRef.current) {
                                                signatureFileRef.current.value = "";
                                            }
                                        }}
                                        label={t("upload_signature")}
                                    />
                                )}
                            </div>

                            {/* Party Stamp (Optional) */}
                            <FileUploadZone
                                inputRef={stampFileRef}
                                onChange={(e) => handleFileUpload(e, "stamp")}
                                isLoading={isUploadingStamp}
                                previewUrl={partyStamp}
                                onClear={clearStamp}
                                label={t("party_stamp")}
                                optional
                            />

                            {/* Submit */}
                            <div className="w-full border-t border-slate-100 pt-4 flex flex-col items-center">
                                <Button
                                    onClick={handleSignClick}
                                    disabled={isSubmitDisabled}
                                    className="bg-[#DC3173] hover:bg-[#c22b65] text-white px-8 py-5 font-bold"
                                >
                                    <CheckCircle2 className="w-4 h-4 mr-2" />
                                    {isSubmitting ? t("submitting") : t("submit_agreement")}
                                </Button>

                                <p className="text-[10px] text-slate-400 text-center max-w-md mx-auto leading-normal mt-4">
                                    {t("by_clicking_submit_agreement_you_legally")}
                                </p>
                            </div>
                        </div>
                    )}
                </Card>
            </div>


        </div>
    );
}