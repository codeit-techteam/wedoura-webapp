import { defineArrayMember, defineField, defineType } from "sanity";

/** A Journal article (/blogs/{slug}). Fields follow BlogPost in the website's types. */
export const article = defineType({
  name: "article",
  title: "Journal article",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string", validation: (rule) => rule.required() }),
    defineField({
      name: "slug",
      type: "slug",
      options: { source: "title", maxLength: 80 },
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "excerpt", type: "text", rows: 3, validation: (rule) => rule.required().max(300) }),
    defineField({
      name: "category",
      type: "string",
      description: "Shown as a tab on the Journal, e.g. Planning, Venues, Décor.",
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "date", title: "Publish date", type: "date", validation: (rule) => rule.required() }),
    defineField({
      name: "readMinutes",
      title: "Reading time (minutes)",
      type: "number",
      validation: (rule) => rule.required().integer().min(1).max(60),
    }),
    defineField({ name: "author", type: "string", initialValue: "Wedoura Editorial" }),
    defineField({ name: "cover", title: "Cover photograph", type: "photo", validation: (rule) => rule.required() }),
    defineField({
      name: "body",
      type: "array",
      of: [defineArrayMember({ type: "articleSection" })],
      validation: (rule) => rule.required().min(1),
    }),
  ],
  orderings: [{ title: "Publish date, newest", name: "dateDesc", by: [{ field: "date", direction: "desc" }] }],
  preview: { select: { title: "title", subtitle: "category", media: "cover" } },
});
