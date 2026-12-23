Goal: fewer parts. The result should be clearly smaller than what is there now.

- `meal.notes` becomes `jsonb` (Tiptap document). Migration: existing text becomes one paragraph per line.
- One module with the Tiptap extensions, used by field, server and import: the server builds the schema with `getSchema`, checks a document with `nodeFromJSON(...).check()`, and gets the text for search and the length limit with `textBetween`. This works in Node without a DOM (tried).
- The meal page draws the JSON with one small recursive Svelte component; no `marked`, no `{@html}`; links only for http(s).
- The form posts the document as JSON in the hidden input `notes`. Tiptap's own defaults instead of overrides wherever possible. The editor may be a plain import of the form component; make sure the meal page does not load it.
- Import (`kind: meals`): notes stay a markdown string in the file and are converted once. Backup: the document as it is. Export of meals: the plain text or `getMarkdown`, whichever is simpler; say which.
- To delete: the escaping and overrides in `src/lib/notes-editor.ts`, the comparison on load, the emphasis limit where it no longer has a use, the plain-textarea fallback, and their specs. Keep: toolbar, styles, pasting markdown, `hasInput` for the editor, the restored input after an expired session, the error and focus for too long notes.
