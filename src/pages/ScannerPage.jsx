import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Paperclip, Send, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import AppShell from "@/components/layout/AppShell";
import SectionCard from "@/components/SectionCard";
import ProgressSteps from "@/components/ai/ProgressSteps";
import InspectionHistoryPanel from "@/components/ai/InspectionHistoryPanel";
import ImageUploader from "@/components/ai/ImageUploader";
import AiObservationCard from "@/components/ai/AiObservationCard";
import InspectionSummaryPanel from "@/components/ai/InspectionSummaryPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  analyzeStructuralImage,
  askInspectionAssistant,
  improveInspectionDetails,
} from "@/services/aiService";
import { defectOptions, severityOptions, structuralComponents } from "@/data/sampleData";
import { useAuth } from "@/hooks/useAuth";
import {
  createInspection,
  createReport,
  listInspections,
  saveFinding,
  updateInspection,
  uploadInspectionImage,
} from "@/services/inspectionService";
import { cn } from "@/lib/utils";

const emptyDetails = {
  buildingName: "Green View Society",
  location: "Andheri East, Mumbai",
  buildingType: "Residential",
  buildingAge: "15",
  ownerName: "Green View Co-operative Housing Society",
  inspectionDate: "2026-07-24",
  inspectorName: "Ar. Nikita Rao",
  inspectionType: "Structural Audit",
};

/**
 * @param {{ urlInspectionId?: string }} [props]
 */
export default function ScannerPage({ urlInspectionId } = {}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [selected, setSelected] = useState(null);
  const [inspectionId, setInspectionId] = useState(null);
  const [imageRecordId, setImageRecordId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [details, setDetails] = useState(emptyDetails);
  const [component, setComponent] = useState("Column");
  const [image, setImage] = useState(null);
const [aiResult, setAiResult] = useState(null);
const [images, setImages] = useState([]);
const [imageResults, setImageResults] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiError, setAiError] = useState(false);
  const [step, setStep] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [improving, setImproving] = useState(false);
  const [question, setQuestion] = useState("");
  const [findingSaved, setFindingSaved] = useState(false);
  const [assistantReply, setAssistantReply] = useState(null);
  const [asking, setAsking] = useState(false);
  const [verification, setVerification] = useState({
    observation: "",
    category: "Crack",
    severity: "Moderate",
    recommendation: "",
    remarks: "",
  });
  const [verifiedFindings, setVerifiedFindings] = useState([]);

  const summaryInspection = selected ?? {
    building: details.buildingName,
    type: details.inspectionType ?? "Structural Audit",
    buildingType: details.buildingType,
    age: `${details.buildingAge} Years Old`,
    location: details.location,
  };

  const { data: inspections = [] } = useQuery({
    queryKey: ["inspections"],
    queryFn: listInspections,
  });

  useEffect(() => {
    if (!urlInspectionId || !inspections.length || selected) return;
    const match = inspections.find((i) => i.id === urlInspectionId);
    if (!match) return;
    setSelected(match);
    setInspectionId(match.id);
    setImageRecordId(null);
    setDetails({
      buildingName: match.building_name ?? match.building ?? "",
      location: match.location ?? "",
      buildingType: match.building_type ?? "Residential",
      buildingAge: match.building_age ?? "",
      ownerName: match.owner_name ?? "",
      inspectionDate: match.inspection_date ?? "",
      inspectorName: match.inspector_name ?? "",
    });
    setStep(1);
  }, [urlInspectionId, inspections, selected]);

  const persistInspection = async () => {
    if (!user) {
      toast.error("Please sign in to save this inspection.");
      return null;
    }
    if (!details.buildingName || !details.location) {
      toast.error("Please complete the required inspection details.");
      return null;
    }
    if (inspectionId) {
      await updateInspection(inspectionId, {
        building_name: details.buildingName,
        location: details.location,
        building_type: details.buildingType,
        building_age: String(details.buildingAge ?? ""),
        owner_name: details.ownerName,
        inspection_date: details.inspectionDate,
        inspector_name: details.inspectorName,
      });
      queryClient.invalidateQueries({ queryKey: ["inspections"] });
      return inspectionId;
    }
    const created = await createInspection(details, user.id);
    setInspectionId(created.id);
    queryClient.invalidateQueries({ queryKey: ["inspections"] });
    return created.id;
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const id = await persistInspection();
      if (id) toast.success("Draft saved successfully.");
    } catch (error) {
      toast.error(error.message ?? "Unable to save this inspection.");
    } finally {
      setSaving(false);
    }
  };

const handleSaveFinding = async () => {
  if (!verifiedFindings.length) {
    toast.error("Please accept at least one AI finding for verification.");
    return;
  }

  const incompleteFinding = verifiedFindings.find(
    (finding) => !finding.verification.observation.trim()
  );

  if (incompleteFinding) {
    toast.error("Please complete the verified observation for every finding.");
    return;
  }

  setSaving(true);

  try {
    const id = await persistInspection();
    if (!id) return;

    for (const finding of verifiedFindings) {
      let imageId = null;

      if (finding.image?.file) {
        const record = await uploadInspectionImage({
          file: finding.image.file,
          inspectionId: id,
          component,
          userId: user.id,
        });

        imageId = record.id;
      }

      await saveFinding({
        inspectionId: id,
        imageId,
        ai: finding.aiResult,
        verified: finding.verification,
        userId: user.id,
      });
    }

    setFindingSaved(true);
    queryClient.invalidateQueries({ queryKey: ["inspections"] });
    setStep(4);

    toast.success(
      `${verifiedFindings.length} verified finding${
        verifiedFindings.length === 1 ? "" : "s"
      } saved successfully.`
    );
  } catch (error) {
    toast.error(error.message ?? "Unable to save the verified findings.");
  } finally {
    setSaving(false);
  }
};

  const update = (key) => (e) => setDetails((d) => ({ ...d, [key]: e.target.value }));
  const updateVerification = (key, value) => setVerification((v) => ({ ...v, [key]: value }));
  const updateVerifiedFinding = (imageId, key, value) => {
  setVerifiedFindings((current) =>
    current.map((finding) =>
      finding.imageId === imageId
        ? {
            ...finding,
            verification: {
              ...finding.verification,
              [key]: value,
            },
          }
        : finding
    )
  );
};

  const handleImprove = async () => {
    if (!details.buildingName || !details.location) {
      toast.error("Please complete the required inspection details.");
      return;
    }
    setImproving(true);
    setDetails(await improveInspectionDetails(details));
    setImproving(false);
    toast.success("Details organised. No engineering information was added.");
  };

  const handleAnalyze = async () => {
  if (!images.length) {
    toast.error("Please upload at least one structural image.");
    return;
  }

  setAnalyzing(true);
  setAiError(false);
  setImageResults([]);

  const results = [];

  try {
    for (let index = 0; index < images.length; index += 1) {
      const currentImage = images[index];

      toast.info(
        `Analyzing image ${index + 1} of ${images.length}: ${currentImage.name}`,
      );

      try {
        const result = await analyzeStructuralImage({
          file: currentImage.file,
          component,
        });

        results.push({
          imageId: currentImage.id,
          image: currentImage,
          result,
          status: "completed",
        });

        setImageResults([...results]);
      } catch (error) {
        console.error(`AI analysis failed for ${currentImage.name}:`, error);

        results.push({
          imageId: currentImage.id,
          image: currentImage,
          result: null,
          status: "error",
          error: error.message ?? "AI analysis failed.",
        });

        setImageResults([...results]);
      }
    }

    if (results.some((item) => item.status === "completed")) {
      setStep(3);
      toast.success("AI analysis completed for the uploaded images.");
    } else {
      setAiError(true);
      toast.error("AI analysis could not be completed.");
    }
  } finally {
    setAnalyzing(false);
  }
};

const acceptAi = (result = aiResult, imageItem = null) => {
  if (!result) return;

  const finding = {
    imageId: imageItem?.imageId ?? image?.id ?? null,
    image: imageItem?.image ?? image ?? null,
    aiResult: result,
    verification: {
      observation: result.observation,
      category: result.category,
      severity: result.severity,
      recommendation: result.remedy ?? "",
      remarks: "",
    },
    status: "accepted",
  };

  setVerifiedFindings((current) => {
    const existingIndex = current.findIndex(
      (item) => item.imageId === finding.imageId
    );

    if (existingIndex === -1) {
      return [...current, finding];
    }

    const updated = [...current];
    updated[existingIndex] = finding;
    return updated;
  });

  setVerification(finding.verification);
  setStep(3);

  toast.success("AI observation and suggested remedy accepted for verification.");
};

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    setAsking(true);
    const reply = await askInspectionAssistant(question);
    setAssistantReply(reply.answer);
    setQuestion("");
    setAsking(false);
  };

  const handleGenerate = async () => {
  if (!findingSaved) {
    toast.error("Please save the engineer-verified finding before generating the report.");
    return;
  }

  setGenerating(true);
    try {
      const id = await persistInspection();
      if (!id) return;
      await updateInspection(id, { status: "Completed" });
      const report = await createReport({ inspectionId: id, userId: user.id });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["inspections"] });
      toast.success("Report generated successfully.");
      navigate({ to: "/reports/$reportId", params: { reportId: report.id } });
    } catch (error) {
  console.error("REPORT GENERATION ERROR:", error);
  toast.error(error.message ?? "Unable to generate the report.");
} finally {
      setGenerating(false);
    }
  };

  return (
    <AppShell title="AI Scanner" subtitle="AI-assisted structural inspection workspace">
      <div className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)_300px]">
        <InspectionHistoryPanel
          selectedId={selected?.id}
          onSelect={(item) => {
            setSelected(item);
            setInspectionId(item.id);
            setImageRecordId(null);
            setDetails({
              buildingName: item.building_name ?? item.building ?? "",
              location: item.location ?? "",
              buildingType: item.building_type ?? "Residential",
              buildingAge: item.building_age ?? "",
              ownerName: item.owner_name ?? "",
              inspectionDate: item.inspection_date ?? "",
              inspectorName: item.inspector_name ?? "",
              inspectionType: item.inspection_type ?? item.type ?? "Structural Audit",
            });
            setStep(1);
          }}
          onNew={() => {
            setSelected(null);
            setInspectionId(null);
            setImageRecordId(null);
            setFindingSaved(false);
            setDetails(emptyDetails);
            setStep(0);
            setImage(null);
            setAiResult(null);
            setImages([]);
            toast.success("New inspection started.");
          }}
        />

        <div className="space-y-4">
          <SectionCard
            title="Inspection Progress"
            description="Track each stage of this inspection."
          >
            <ProgressSteps current={step} />
          </SectionCard>

          <SectionCard
            title="Building & Inspection Details"
            action={
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl"
                onClick={handleImprove}
                disabled={improving}
              >
                <Wand2 className="mr-1.5 h-3.5 w-3.5" />
                {improving ? "Improving…" : "Improve Details with AI"}
              </Button>
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="buildingName">Building name</Label>
                <Input
                  id="buildingName"
                  className="rounded-xl"
                  value={details.buildingName}
                  onChange={update("buildingName")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="location">Building location</Label>
                <Input
                  id="location"
                  className="rounded-xl"
                  value={details.location}
                  onChange={update("location")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="buildingType">Building type</Label>
                <Select
                  value={details.buildingType}
                  onValueChange={(v) => setDetails((d) => ({ ...d, buildingType: v }))}
                >
                  <SelectTrigger id="buildingType" className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Residential", "Commercial", "Industrial", "Institutional"].map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="buildingAge">Building age (years)</Label>
                <Input
                  id="buildingAge"
                  type="number"
                  className="rounded-xl"
                  value={details.buildingAge}
                  onChange={update("buildingAge")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ownerName">Owner or responsible authority</Label>
                <Input
                  id="ownerName"
                  className="rounded-xl"
                  value={details.ownerName}
                  onChange={update("ownerName")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inspectionDate">Inspection date</Label>
                <Input
                  id="inspectionDate"
                  type="date"
                  className="rounded-xl"
                  value={details.inspectionDate}
                  onChange={update("inspectionDate")}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="inspectorName">Inspector name</Label>
                <Input
                  id="inspectorName"
                  className="rounded-xl"
                  value={details.inspectorName}
                  onChange={update("inspectorName")}
                />
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Structural Component"
            description="Select the component being inspected."
          >
            <div className="flex flex-wrap gap-2" role="group" aria-label="Structural component">
              {structuralComponents.map((item) => (
                <button
                  key={item}
                  onClick={() => setComponent(item)}
                  aria-pressed={component === item}
                  className={cn(
                    "rounded-full border border-border px-3.5 py-1.5 text-sm transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    component === item
                      ? "border-brand bg-brand text-primary-foreground"
                      : "bg-card hover:bg-muted",
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Upload Structural Images">
  <ImageUploader
    images={images}
    disabled={analyzing}
    onImages={(newImages) => {
      setImages(newImages);
      setStep(2);
    }}
    onRemove={(id) => {
      setImages((current) => current.filter((img) => img.id !== id));
    }}
    onAnalyze={handleAnalyze}
  />
</SectionCard>

          <SectionCard title="AI Preliminary Observations">
  {analyzing && (
    <AiObservationCard
      result={null}
      loading={true}
      error={false}
    />
  )}

  {!analyzing && imageResults.length === 0 && (
    <AiObservationCard
      result={null}
      loading={false}
      error={aiError}
    />
  )}

  <div className="space-y-6">
    {imageResults.map((item, index) => (
      <div
        key={item.imageId}
        className="rounded-2xl border border-border bg-card p-4"
      >
        <div className="mb-4">
          <p className="text-sm font-semibold">
            Finding {index + 1}
          </p>
          <p className="text-xs text-muted-foreground">
            {item.image.name}
          </p>
        </div>

        {item.status === "completed" ? (
          <AiObservationCard
  result={item.result}
  loading={false}
  error={false}
  onAccept={() => {
    setAiResult(item.result);
    setImage(item.image);
    acceptAi(item.result, item);
  }}
  onEdit={() => {
    setAiResult(item.result);
    setImage(item.image);
    acceptAi(item.result, item);
    toast.success("You can now edit this AI-generated finding.");
  }}
  onReject={() => {
    setImageResults((current) =>
      current.filter((finding) => finding.imageId !== item.imageId)
    );
    toast.success(`Finding ${index + 1} rejected.`);
  }}
/>
        ) : (
          <AiObservationCard
            result={null}
            loading={false}
            error={true}
          />
        )}
      </div>
    ))}
  </div>
</SectionCard>

          {verifiedFindings.length > 0 && (
  <SectionCard
    title="Engineer Verification"
    description="Review and edit each AI finding individually. Each finding remains connected to its corresponding image."
  >
    <div className="space-y-6">
      {verifiedFindings.map((finding, index) => (
        <div
          key={finding.imageId}
          className="rounded-2xl border border-border bg-muted/20 p-4"
        >
          <div className="mb-4">
            <p className="text-sm font-semibold">
              Finding {index + 1}
            </p>
            <p className="text-xs text-muted-foreground">
              {finding.image?.name ?? "Uploaded image"}
            </p>
          </div>

          <div className="grid gap-4">
            <div className="space-y-1.5">
              <Label htmlFor={`verifiedObservation-${finding.imageId}`}>
                Verified observation
              </Label>
              <Textarea
                id={`verifiedObservation-${finding.imageId}`}
                className="min-h-24 rounded-xl"
                value={finding.verification.observation}
                onChange={(e) =>
                  updateVerifiedFinding(
                    finding.imageId,
                    "observation",
                    e.target.value
                  )
                }
                placeholder="Describe the verified structural condition observed on site."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={`defectCategory-${finding.imageId}`}>
                  Defect category
                </Label>
                <Select
                  value={finding.verification.category}
                  onValueChange={(value) =>
                    updateVerifiedFinding(
                      finding.imageId,
                      "category",
                      value
                    )
                  }
                >
                  <SelectTrigger
                    id={`defectCategory-${finding.imageId}`}
                    className="rounded-xl"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {defectOptions.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`finalSeverity-${finding.imageId}`}>
                  Final severity
                </Label>
                <Select
                  value={finding.verification.severity}
                  onValueChange={(value) =>
                    updateVerifiedFinding(
                      finding.imageId,
                      "severity",
                      value
                    )
                  }
                >
                  <SelectTrigger
                    id={`finalSeverity-${finding.imageId}`}
                    className="rounded-xl"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {severityOptions.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`recommendation-${finding.imageId}`}>
                Recommendation
              </Label>
              <Textarea
                id={`recommendation-${finding.imageId}`}
                className="min-h-20 rounded-xl"
                value={finding.verification.recommendation}
                onChange={(e) =>
                  updateVerifiedFinding(
                    finding.imageId,
                    "recommendation",
                    e.target.value
                  )
                }
                placeholder="Remedial measures, monitoring plan and timeline."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`remarks-${finding.imageId}`}>
                Engineer remarks
              </Label>
              <Textarea
                id={`remarks-${finding.imageId}`}
                className="min-h-20 rounded-xl"
                value={finding.verification.remarks}
                onChange={(e) =>
                  updateVerifiedFinding(
                    finding.imageId,
                    "remarks",
                    e.target.value
                  )
                }
                placeholder="Additional professional remarks."
              />
            </div>
          </div>
        </div>
            ))}

      <Button
        className="rounded-xl sm:w-fit"
        onClick={handleSaveFinding}
        disabled={saving}
      >
        {saving ? "Saving All Findings…" : "Save All Verified Findings"}
      </Button>
    </div>
  </SectionCard>
)}

          <SectionCard title="NimaStruct AI Assistant">
            {assistantReply && (
              <p className="mb-3 rounded-xl border border-border bg-muted/50 p-3 text-sm">
                {assistantReply}
              </p>
            )}
            <form onSubmit={handleAsk} className="flex items-center gap-2">
              <Sparkles className="hidden h-4 w-4 shrink-0 text-brand sm:block" />
              <Input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask NimaStruct AI about this inspection…"
                aria-label="Ask NimaStruct AI about this inspection"
                className="h-11 rounded-xl"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Attach image"
                className="h-11 w-11 shrink-0 rounded-xl"
              >
                <Paperclip className="h-4 w-4" />
              </Button>
              <Button
                type="submit"
                size="icon"
                aria-label="Send question"
                className="h-11 w-11 shrink-0 rounded-xl"
                disabled={asking}
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
            <p className="mt-2 text-xs text-muted-foreground">
              The assistant provides preliminary guidance only and cannot issue a structural safety
              certificate.
            </p>
          </SectionCard>
        </div>

        <InspectionSummaryPanel
          inspection={summaryInspection}
          step={step}
          generating={generating}
          onSaveDraft={handleSaveDraft}
          onReview={() => toast.success("Inspection sent for engineer review.")}
          onGenerateReport={handleGenerate}
        />
      </div>
    </AppShell>
  );
}
