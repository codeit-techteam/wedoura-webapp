import { redirect } from "next/navigation";

/** Old /saved URL → /moodboards. */
export default function SavedRedirectPage() {
  redirect("/moodboards");
}
