import { createClient } from "@/lib/supabase/client";

export type AdminModule = "enrollments" | "faculty" | "content" | "tests" | "checkpoints";
const moduleFields: Record<AdminModule, readonly string[]> = {
  enrollments: ["profiles", "programs", "batches", "enrollments"],
  faculty: ["profiles", "programs", "subjects", "batches", "assignments", "batchFaculty"],
  content: ["profiles", "programs", "subjects", "chapters", "topics", "content"],
  tests: ["programs", "subjects", "batches", "questions", "tests"],
  checkpoints: ["content", "questions", "checkpoints"],
};
export async function loadAdminData(mode: AdminModule) {
  const db = createClient();
  const needs = new Set(moduleFields[mode]);
  const skip = () => Promise.resolve({ data: [], error: null });
  const [
    profiles,
    programs,
    batches,
    subjects,
    chapters,
    topics,
    enrollments,
    assignments,
    batchFaculty,
    content,
    questions,
    tests,
    checkpoints,
  ] = await Promise.all([
    needs.has("profiles") ? db
      .from("profiles")
      .select("id,full_name,email,role,is_active")
      .eq("role", mode === "enrollments" ? "student" : "teacher")
      .order("full_name") : skip(),
    needs.has("programs") ? db.from("programs").select("id,name,exam_id,status,access_validity_days").order("name") : skip(),
    needs.has("batches") ? db.from("batches").select("id,name,program_id,status,access_starts_at,access_expires_at").order("name") : skip(),
    needs.has("subjects") ? db.from("subjects").select("id,name").order("name") : skip(),
    needs.has("chapters") ? db.from("chapters").select("id,name,subject_id").order("name") : skip(),
    needs.has("topics") ? db.from("topics").select("id,name,subject_id,chapter_id").order("name") : skip(),
    needs.has("enrollments") ? db
      .from("enrollments")
      .select("*")
      .order("created_at", { ascending: false }) : skip(),
    needs.has("assignments") ? db
      .from("faculty_assignments")
      .select("*")
      .order("created_at", { ascending: false }) : skip(),
    needs.has("batchFaculty") ? db.from("batch_faculty").select("*") : skip(),
    needs.has("content") ? db.from("learning_content").select("*").order("display_order") : skip(),
    needs.has("questions") ? db
      .from("questions")
      .select("id,prompt,subject_id,status")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(200) : skip(),
    needs.has("tests") ? db
      .from("tests")
      .select("*,test_questions(question_id),test_batches(batch_id)")
      .order("created_at", { ascending: false }) : skip(),
    needs.has("checkpoints") ? db
      .from("video_checkpoints")
      .select("*,questions(prompt),learning_content(title)")
      .order("trigger_seconds") : skip(),
  ]);
  for (const result of [
    profiles,
    programs,
    batches,
    subjects,
    chapters,
    topics,
    enrollments,
    assignments,
    batchFaculty,
    content,
    questions,
    tests,
    checkpoints,
  ])
    if (result.error) throw new Error(result.error.message);
  return {
    profiles: profiles.data || [],
    programs: programs.data || [],
    batches: batches.data || [],
    subjects: subjects.data || [],
    chapters: chapters.data || [],
    topics: topics.data || [],
    enrollments: enrollments.data || [],
    assignments: assignments.data || [],
    batchFaculty: batchFaculty.data || [],
    content: content.data || [],
    questions: questions.data || [],
    tests: tests.data || [],
    checkpoints: checkpoints.data || [],
  };
}
export type AdminData = Awaited<ReturnType<typeof loadAdminData>>;
function fail(error: { message: string; code?: string } | null) {
  if (error?.code === "23505") throw new Error("This record already exists. Edit the existing enrollment or assignment.");
  if (error) throw new Error(error.message);
}
export async function saveEnrollment(value: Record<string, unknown>) {
  const db = createClient();
  const id = typeof value.id === "string" ? value.id : null;
  const mutation = id
    ? db.from("enrollments").update(value).eq("id", id)
    : db.from("enrollments").insert(value);
  const { error, data } = await mutation.select("id").single();
  fail(error);
  if (!data) throw new Error("Enrollment changes could not be confirmed.");
}
export async function setFacultyActive(id: string, is_active: boolean) {
  const { error, data } = await createClient().rpc("admin_update_managed_profile", { target: id, expected_role: "teacher", desired: is_active, changes: {} });
  fail(error);
  if (!data) throw new Error("Account status could not be confirmed.");
}
export async function saveFacultyAssignment(value: Record<string, unknown>) {
  const { error } = await createClient()
    .from("faculty_assignments")
    .insert(value);
  fail(error);
}
export async function removeFacultyAssignment(id: string) {
  const { error } = await createClient()
    .from("faculty_assignments")
    .delete()
    .eq("id", id);
  fail(error);
}
export async function saveBatchFaculty(batch_id: string, faculty_id: string) {
  const { error } = await createClient()
    .from("batch_faculty")
    .upsert({ batch_id, faculty_id });
  fail(error);
}
export async function removeBatchFaculty(batch_id: string, faculty_id: string) {
  const { error } = await createClient()
    .from("batch_faculty")
    .delete()
    .match({ batch_id, faculty_id });
  fail(error);
}
export async function saveContent(value: Record<string, unknown>) {
  const { error } = await createClient().from("learning_content").upsert(value);
  fail(error);
}
export async function deleteContent(row: {
  id: string;
  storage_bucket?: string | null;
  storage_path?: string | null;
}) {
  const db = createClient();
  const [progress,checkpoints]=await Promise.all([db.from("video_progress").select("content_id",{count:"exact",head:true}).eq("content_id",row.id),db.from("video_checkpoints").select("id",{count:"exact",head:true}).eq("video_id",row.id)]);
  fail(progress.error);fail(checkpoints.error);
  if((progress.count||0)>0||(checkpoints.count||0)>0)throw new Error("This content has learning history or checkpoints. Archive it instead.");
  const { error } = await db.from("learning_content").delete().eq("id", row.id);
  fail(error);
  if (row.storage_bucket && row.storage_path) {
    const removed = await db.storage
      .from(row.storage_bucket)
      .remove([row.storage_path]);
    fail(removed.error);
  }
}
export async function uploadMaterial(file: File, path: string) {
  const db = createClient(),
    bucket = "learning-content";
  const result = await db.storage
    .from(bucket)
    .upload(path, file, { contentType: file.type, upsert: false });
  fail(result.error);
  return { bucket, path, mime_type: file.type, byte_size: file.size };
}
export async function replaceMaterial(
  file: File,
  row: { id: string; storage_bucket?: string | null; storage_path?: string | null },
) {
  const nextPath = `content/${row.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
  const uploaded = await uploadMaterial(file, nextPath);
  try {
    await saveContent({
      id: row.id,
      storage_bucket: uploaded.bucket,
      storage_path: uploaded.path,
      mime_type: uploaded.mime_type,
      byte_size: uploaded.byte_size,
    });
  } catch (error) {
    await createClient().storage.from(uploaded.bucket).remove([uploaded.path]);
    throw error;
  }
  if (row.storage_bucket && row.storage_path)
    fail((await createClient().storage.from(row.storage_bucket).remove([row.storage_path])).error);
}
export async function saveTest(
  value: Record<string, unknown>,
  questionIds: string[],
  batchIds: string[],
) {
  const db = createClient();
  const { data, error } = await db
    .from("tests")
    .upsert(value)
    .select("id")
    .single();
  fail(error);
  if (!data) throw new Error("Test could not be saved");
  const id = data.id;
  fail((await db.from("test_questions").delete().eq("test_id", id)).error);
  fail((await db.from("test_batches").delete().eq("test_id", id)).error);
  if (questionIds.length)
    fail(
      (
        await db
          .from("test_questions")
          .insert(
            questionIds.map((question_id, display_order) => ({
              test_id: id,
              question_id,
              display_order,
            })),
          )
      ).error,
    );
  if (batchIds.length)
    fail(
      (
        await db
          .from("test_batches")
          .insert(batchIds.map((batch_id) => ({ test_id: id, batch_id })))
      ).error,
    );
}
export async function saveCheckpoint(value: Record<string, unknown>) {
  const { error } = await createClient()
    .from("video_checkpoints")
    .upsert(value);
  fail(error);
}
