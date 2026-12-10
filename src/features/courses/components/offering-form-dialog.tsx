"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  useCreateCourseOffering,
  useUpdateCourseOffering,
} from "@/features/courses/hooks/useOfferings";
import type { FullCourseOffering } from "@/features/courses/types/course.types";
import { get } from "@/lib/api/client";
import type { ApiResponse } from "@/types/api.types";

interface CourseOption {
  id: string;
  code: string;
  title: string;
  department: { id: string };
}

interface SemesterOption {
  id: string;
  name: string;
  isCurrent: boolean;
}

interface ProgrammeOption {
  id: string;
  code: string;
  name: string;
  department: { id: string };
}

type OfferingFormDialogProps = {
  open: boolean;
  onClose: () => void;
  offering?: FullCourseOffering | null;
};

export function OfferingFormDialog({
  open,
  onClose,
  offering = null,
}: OfferingFormDialogProps) {
  const isEditing = Boolean(offering);
  const createOffering = useCreateCourseOffering();
  const updateOffering = useUpdateCourseOffering(offering?.id ?? "");

  const [courseId, setCourseId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [programmeId, setProgrammeId] = useState("");
  const [eligibleProgrammeIds, setEligibleProgrammeIds] = useState<string[]>([]);
  const [section, setSection] = useState("A");
  const [capacity, setCapacity] = useState(100);

  const { data: coursesData } = useQuery({
    queryKey: ["offering-form-courses"],
    queryFn: () => get<ApiResponse<CourseOption[]>>("/courses/?pageSize=100"),
    enabled: open,
    staleTime: 5 * 60_000,
  });
  const { data: semestersData } = useQuery({
    queryKey: ["offering-form-semesters"],
    queryFn: () => get<ApiResponse<SemesterOption[]>>("/semesters/"),
    enabled: open,
    staleTime: 5 * 60_000,
  });
  const { data: programmesData } = useQuery({
    queryKey: ["offering-form-programmes"],
    queryFn: () => get<ApiResponse<ProgrammeOption[]>>("/programmes/"),
    enabled: open,
    staleTime: 5 * 60_000,
  });

  const courses = coursesData?.data ?? [];
  const semesters = semestersData?.data ?? [];
  const programmes = programmesData?.data ?? [];

  const availableCourses = useMemo(() => {
    const programme = programmes.find((item) => item.id === programmeId);
    return courses.filter(
      (course) => !programme || course.department.id === programme.department.id
    );
  }, [courses, programmes, programmeId]);

  useEffect(() => {
    if (!open) return;
    if (offering) {
      setCourseId(offering.course.id);
      setSemesterId(offering.semester.id);
      setProgrammeId(offering.programme.id);
      setEligibleProgrammeIds(offering.eligibleProgrammes.map((p) => p.id));
      setSection(offering.section);
      setCapacity(offering.capacity);
      return;
    }
    setCourseId("");
    setSemesterId("");
    setProgrammeId("");
    setEligibleProgrammeIds([]);
    setSection("A");
    setCapacity(100);
  }, [open, offering]);

  const isPending = createOffering.isPending || updateOffering.isPending;

  function handleClose() {
    if (isPending) return;
    onClose();
  }

  function handleSave(e?: React.FormEvent) {
    e?.preventDefault();
    if (!courseId || !semesterId || !programmeId) return;

    const payload = {
      courseId,
      semesterId,
      programmeId,
      eligibleProgrammeIds,
      section: section.trim() || "A",
      capacity: Number(capacity) || 100,
    };

    const options = { onSuccess: () => onClose() };
    if (!offering) {
      createOffering.mutate(payload, options);
      return;
    }
    updateOffering.mutate(payload, options);
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={isEditing ? "Edit Course Offering" : "Create Course Offering"}
      description="Schedule a course for delivery in a semester, programme, and section."
      locked={isPending}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={handleClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            onClick={() => handleSave()}
            loading={isPending}
            disabled={!courseId || !semesterId || !programmeId}
          >
            {isEditing ? "Save Changes" : "Create Offering"}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium">Course</label>
          <Select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            placeholder="Select course from catalog"
            options={availableCourses.map((c) => ({
              value: c.id,
              label: `${c.code} — ${c.title}`,
            }))}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Semester</label>
            <Select
              value={semesterId}
              onChange={(e) => setSemesterId(e.target.value)}
              placeholder="Select semester"
              options={semesters.map((s) => ({
                value: s.id,
                label: s.isCurrent ? `${s.name} (Current)` : s.name,
              }))}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Programme</label>
            <Select
              value={programmeId}
              onChange={(e) => {
                setProgrammeId(e.target.value);
                setCourseId("");
              }}
              placeholder="Select programme"
              options={programmes.map((p) => ({
                value: p.id,
                label: `${p.code} — ${p.name}`,
              }))}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-medium">
              Additional eligible programmes
            </label>
            <Select
              multiple
              size={Math.min(6, Math.max(3, programmes.length || 3))}
              value={eligibleProgrammeIds}
              onChange={(e) =>
                setEligibleProgrammeIds(
                  Array.from(e.target.selectedOptions, (option) => option.value)
                )
              }
              options={programmes
                .filter((programme) => programme.id !== programmeId)
                .map((programme) => ({
                  value: programme.id,
                  label: `${programme.code} — ${programme.name}`,
                }))}
              className="h-auto min-h-24"
            />
            <p className="text-muted-foreground text-[11px]">
              Hold Ctrl or Command to select programmes approved for this shared
              offering. The primary programme is already included.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Section</label>
            <Input
              value={section}
              onChange={(e) => setSection(e.target.value)}
              placeholder="e.g. A, B, or Evening"
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Student Capacity</label>
            <Input
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              min={1}
              required
            />
          </div>
        </div>
      </form>
    </Dialog>
  );
}
