import { defineArrayMember, defineField, defineType } from "sanity";

/** A photograph with alt text. */
export const photo = defineType({
  name: "photo",
  title: "Photograph",
  type: "image",
  options: { hotspot: true },
  fields: [
    defineField({
      name: "alt",
      title: "Alt text",
      type: "string",
      description: "What the photograph shows, for screen readers and search.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "credit",
      title: "Photographer credit",
      type: "string",
    }),
  ],
});

export const articleSection = defineType({
  name: "articleSection",
  title: "Section",
  type: "object",
  fields: [
    defineField({ name: "heading", type: "string" }),
    defineField({
      name: "paragraphs",
      type: "array",
      of: [defineArrayMember({ type: "text", rows: 4 })],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({ name: "photo", type: "photo" }),
  ],
  preview: { select: { title: "heading", media: "photo" } },
});
